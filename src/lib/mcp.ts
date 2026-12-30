import { AppError } from "./errors";
import { currentRelease } from "./core";
import { listByFolder, listByTag, readCoreNote, searchVault, vaultIndex } from "./overlay";
import { createStaging } from "./staging";
import { runHousekeeping } from "./housekeeping";
import { getServerSettings } from "./settings";
import { requireScope, type Actor } from "./users";
import { scopeSatisfied } from "./scopes";
import { writeAudit } from "./audit";

type JsonRpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

const TOOLS = [
  {
    name: "search_notes",
    description: "Search the shared core and your private overlay. Hybrid ranking when enabled.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" }, mode: { type: "string", enum: ["keyword", "hybrid"] } },
      required: ["query"],
    },
    scope: "read",
  },
  {
    name: "read_note",
    description: "Read a core playbook or one of your personal notes, including annotations.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" }, layer: { type: "string", enum: ["core", "personal"] } },
      required: ["id"],
    },
    scope: "read",
  },
  {
    name: "read_flow",
    description: "Read the original Flow Builder JSON for a core playbook.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    scope: "read",
  },
  {
    name: "list_by_tag",
    description: "List core and personal notes that carry a tag or collection name.",
    inputSchema: { type: "object", properties: { tag: { type: "string" } }, required: ["tag"] },
    scope: "read",
  },
  {
    name: "list_by_folder",
    description: "List notes in a core collection or personal folder.",
    inputSchema: { type: "object", properties: { folder: { type: "string" } }, required: ["folder"] },
    scope: "read",
  },
  {
    name: "list_vault",
    description: "List the merged vault index for the authenticated user.",
    inputSchema: { type: "object", properties: {} },
    scope: "read",
  },
  {
    name: "create_staged_note",
    description: "Propose a personal note in the staging inbox. A human must promote it.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        body: { type: "string" },
        folder: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
      },
      required: ["title", "body"],
    },
    scope: "write-staging",
  },
  {
    name: "update_staged_note",
    description: "Update a staged note proposal that has not been promoted.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" }, title: { type: "string" }, body: { type: "string" } },
      required: ["id"],
    },
    scope: "write-staging",
  },
  {
    name: "propose_annotation",
    description: "Propose an annotation on a core note. It stays staged until a human promotes it.",
    inputSchema: {
      type: "object",
      properties: { target: { type: "string" }, body: { type: "string" } },
      required: ["target", "body"],
    },
    scope: "write-staging",
  },
  {
    name: "propose_core_change",
    description: "Propose a change to a core playbook. Core files stay immutable until an operator publishes a new release.",
    inputSchema: {
      type: "object",
      properties: { target: { type: "string" }, summary: { type: "string" }, body: { type: "string" } },
      required: ["target", "summary", "body"],
    },
    scope: "write-staging",
  },
  {
    name: "consult_manual",
    description: "Retrieve up to two BM25 manual cards for a heutagogy domain key. Read-only.",
    inputSchema: {
      type: "object",
      properties: { domain_key: { type: "string" }, query: { type: "string" } },
      required: ["domain_key", "query"],
    },
    scope: "read",
  },
  {
    name: "run_housekeeping",
    description: "Run a vault hygiene check and store the report. Does not modify notes.",
    inputSchema: {
      type: "object",
      properties: {
        kind: {
          type: "string",
          enum: ["all", "frontmatter", "links", "duplicates", "stale", "tags", "moc", "flows"],
        },
      },
    },
    scope: "read",
  },
  {
    name: "start_flow_run",
    description: "Start an intelligent run of a vault flow. The runner walks the graph, uses tools, and pauses for human steps or risky approvals.",
    inputSchema: {
      type: "object",
      properties: {
        note_id: { type: "string" },
        flow_name: { type: "string" },
        goal: { type: "string" },
        context: { type: "string" },
        max_steps: { type: "number", description: "Optional step budget for this run. The default is generous enough for the closed loop. The run pauses for review when the budget is used up." },
        max_tokens: { type: "number" },
        max_ms: { type: "number" },
      },
      required: ["note_id", "goal"],
    },
    scope: "run:flows",
  },
  {
    name: "get_flow_run",
    description: "Inspect one of your flow runs, including the current node, transcript, and pending approval.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    scope: "read",
  },
  {
    name: "approve_flow_run",
    description: "Approve or deny a risky tool the runner paused for.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" }, approve: { type: "boolean" } },
      required: ["id"],
    },
    scope: "run:flows",
  },
  {
    name: "answer_flow_run",
    description: "Answer a human checkpoint or mark a real-world checklist step done, then resume the run.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" }, answer: { type: "string" }, done: { type: "boolean" } },
      required: ["id"],
    },
    scope: "run:flows",
  },
  {
    name: "resume_flow_run",
    description: "Resume a paused flow run.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        max_steps: { type: "number" },
        max_tokens: { type: "number" },
        max_ms: { type: "number" },
      },
      required: ["id"],
    },
    scope: "run:flows",
  },
  {
    name: "cancel_flow_run",
    description: "Cancel a flow run.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    scope: "run:flows",
  },
];

function toolsFor(actor: Actor) {
  return TOOLS.filter((tool) => {
    if (tool.scope === "read") return true;
    if (scopeSatisfied(actor.scopes, tool.scope) || actor.scopes.includes("write")) return true;
    if (tool.scope === "write" && actor.kind !== "token") return true;
    return actor.kind !== "token" && tool.scope === "write-staging";
  }).map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema,
  }));
}

async function callTool(actor: Actor, name: string, args: Record<string, unknown>) {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) throw new AppError(404, "unknown_tool", `Unknown tool ${name}`);
  if (tool.scope !== "read") requireScope(actor, tool.scope);
  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: `mcp.${name}`,
    detail: { args: Object.keys(args) },
  });

  switch (name) {
    case "search_notes":
      return searchVault(actor, String(args.query || ""));
    case "read_note": {
      const id = String(args.id || "");
      if (args.layer === "personal") {
        const { readPersonalRendered } = await import("./overlay");
        return readPersonalRendered(actor, id);
      }
      try {
        return await readCoreNote(actor, id);
      } catch (error) {
        if (error instanceof AppError && error.status === 404) {
          const { readPersonalRendered } = await import("./overlay");
          return readPersonalRendered(actor, id);
        }
        throw error;
      }
    }
    case "read_flow": {
      const release = await currentRelease();
      const note = release.manifest.notes[String(args.id || "")];
      if (!note) throw new AppError(404, "not_found", "Flow not found");
      return JSON.parse(release.files[note.flow] || "{}");
    }
    case "list_by_tag":
      return listByTag(actor, String(args.tag || ""));
    case "list_by_folder":
      return listByFolder(actor, String(args.folder || ""));
    case "list_vault":
      return vaultIndex(actor);
    case "create_staged_note":
      return createStaging(actor, "note", {
        title: args.title,
        body: args.body,
        folder: args.folder || "Personal",
        tags: args.tags || [],
      });
    case "update_staged_note": {
      const { sql } = await import("./db");
      const id = String(args.id || "");
      const row = await sql(`SELECT * FROM staging_items WHERE id = $1 AND user_id = $2 AND status = 'staged'`, [
        id,
        actor.user.id,
      ]);
      if (!row[0]) throw new AppError(404, "not_found", "Staged note not found");
      const payload = typeof row[0].payload === "string" ? JSON.parse(String(row[0].payload)) : row[0].payload;
      const next = { ...(payload as object), ...args };
      await sql(`UPDATE staging_items SET payload = $3::jsonb, updated_at = now() WHERE id = $1 AND user_id = $2`, [
        id,
        actor.user.id,
        JSON.stringify(next),
      ]);
      return { id, payload: next };
    }
    case "propose_annotation":
      return createStaging(actor, "annotation", { target: args.target, body: args.body });
    case "propose_core_change":
      return createStaging(actor, "core_proposal", {
        target: args.target,
        summary: args.summary,
        body: args.body,
      });
    case "consult_manual": {
      const { consultManual } = await import("./manuals");
      return consultManual(String(args.domain_key || ""), String(args.query || ""));
    }
    case "run_housekeeping":
      return runHousekeeping(String(args.kind || "all"), actor.user.id);
    case "start_flow_run": {
      const { startRun } = await import("./runner/store");
      return startRun(actor, {
        noteId: String(args.note_id || ""),
        flowName: args.flow_name ? String(args.flow_name) : undefined,
        goal: String(args.goal || ""),
        context: String(args.context || ""),
        budget: args,
      });
    }
    case "get_flow_run": {
      const { getRun } = await import("./runner/store");
      return getRun(actor.user.id, String(args.id || ""));
    }
    case "approve_flow_run": {
      const { approveRun } = await import("./runner/store");
      return approveRun(actor, String(args.id || ""), args.approve !== false);
    }
    case "answer_flow_run": {
      const { answerRun } = await import("./runner/store");
      return answerRun(actor, String(args.id || ""), String(args.answer || ""), args.done !== false);
    }
    case "resume_flow_run": {
      const { resumeRun } = await import("./runner/store");
      return resumeRun(actor, String(args.id || ""), args);
    }
    case "cancel_flow_run": {
      const { cancelRun } = await import("./runner/store");
      return cancelRun(actor, String(args.id || ""));
    }
    default:
      throw new AppError(404, "unknown_tool", `Unknown tool ${name}`);
  }
}

export async function handleMcp(actor: Actor, message: JsonRpc) {
  const settings = await getServerSettings();
  if (!settings.features.mcp) throw new AppError(403, "disabled", "MCP is disabled");
  const id = message.id ?? null;
  const method = message.method || "";
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "shared-core-vault", version: "1.0.0" },
        instructions:
          "Read AGENTS.md. Search before writing. Agent writes go to staging and need human promotion. Destructive tools are not offered.",
      },
    };
  }
  if (method === "notifications/initialized" || method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: toolsFor(actor) } };
  }
  if (method === "tools/call") {
    const params = message.params || {};
    const name = String(params.name || "");
    const args = (params.arguments || {}) as Record<string, unknown>;
    try {
      const result = await callTool(actor, name, args);
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], structuredContent: result },
      };
    } catch (error) {
      const messageText = error instanceof Error ? error.message : "Tool failed";
      return {
        jsonrpc: "2.0",
        id,
        result: { isError: true, content: [{ type: "text", text: messageText }] },
      };
    }
  }
  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
}
