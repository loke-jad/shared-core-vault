import type { FlowNode, RunState } from "./types";
import { getRunnerSettings, runnerAllowList } from "./settings";
import { matchAllowedUrl, redirectAllowed } from "./allowlist";
import { writeAudit } from "../audit";

export type ModelDecision = { branch: string; reason: string; tokens: number };
export type ModelStep = {
  summary: string;
  tools: { name: string; args: Record<string, unknown> }[];
  askHuman?: string;
  tokens: number;
};

export async function chooseBranch(node: FlowNode, state: RunState): Promise<ModelDecision> {
  const labels = node.branches || [];
  const scripted = state.choices[node.id] || state.choices[node.text];
  if (scripted?.length) {
    const next = scripted.shift() || labels[0] || "";
    return { branch: labels.includes(next) ? next : labels[0] || next, reason: `Scripted choice: ${next}`, tokens: 8 };
  }
  const settings = await getRunnerSettings();
  if (settings.provider === "openai" && (await canCallModel(settings))) {
    const parsed = await callOpenAi(settings, state, {
      task: "decision",
      question: node.text,
      branches: labels,
    });
    const branch = labels.includes(String(parsed.branch || "")) ? String(parsed.branch) : labels[0] || "";
    return { branch, reason: String(parsed.reason || "Model chose this branch from the run evidence."), tokens: Number(parsed.tokens || 40) };
  }
  const hay = `${state.goal}\n${state.context}`;
  const hit = [...labels]
    .sort((a, b) => b.length - a.length)
    .find((label) => mentionsLabel(hay, label));
  const branch = hit || labels[0] || "";
  return {
    branch,
    reason: hit ? `The goal or evidence mentions “${hit}”.` : `No branch was named in the goal, so the runner took “${branch}”.`,
    tokens: 12,
  };
}

export async function planStep(node: FlowNode, state: RunState): Promise<ModelStep> {
  const settings = await getRunnerSettings();
  if (settings.provider === "openai" && (await canCallModel(settings))) {
    const parsed = await callOpenAi(settings, state, { task: "step", step: node.text });
    const tools = Array.isArray(parsed.tools) ? parsed.tools : [];
    return {
      summary: String(parsed.summary || node.text),
      tools: tools
        .filter((tool): tool is { name: string; args?: Record<string, unknown> } => Boolean(tool && typeof tool === "object" && "name" in tool))
        .map((tool) => ({ name: String(tool.name), args: tool.args || {} })),
      askHuman: parsed.askHuman ? String(parsed.askHuman) : undefined,
      tokens: Number(parsed.tokens || 40),
    };
  }
  return mockStep(node, state);
}

function mentionsLabel(hay: string, label: string) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^A-Za-z0-9])${escaped}(?:$|[^A-Za-z0-9])`, "i").test(hay);
}

function mockStep(node: FlowNode, state: RunState): ModelStep {
  const tools: ModelStep["tools"] = [];
  const text = node.text;
  if (/consult_manual|BM25|manual card/i.test(text)) {
    const domain = text.match(/coding\/[a-z]+|sysadmin|logic|organization|extrapolation|sports_betting/)?.[0] || "python";
    tools.push({ name: "consult_manual", args: { domain_key: domain, query: state.goal || text.slice(0, 80) } });
  } else if (/\bsearch\b/i.test(text)) {
    tools.push({ name: "vault_search", args: { query: state.goal || text.slice(0, 80) } });
  }
  if (/https?:\/\//.test(text)) {
    const url = text.match(/https?:\/\/[^\s)|]+/)?.[0];
    if (url) tools.push({ name: "fetch_link", args: { url } });
  }
  if (/\bshell:\s*(.+)$/i.test(text) || /\brun shell\b/i.test(text)) {
    const command = text.match(/shell:\s*(.+)$/i)?.[1] || "echo blocked";
    tools.push({ name: "shell", args: { command } });
  }
  if (/\bwrite (a |the )?note\b/i.test(text)) {
    tools.push({
      name: "write_staging_note",
      args: { title: `Run note: ${node.id}`, body: `${state.goal}\n\n${text}` },
    });
  }
  const lesson = state.lessonsUsed[0];
  const summary = lesson
    ? `Did “${text}”. Prior lesson for this flow: ${lesson.body}`
    : `Did “${text}” for goal: ${state.goal}`;
  return { summary, tools, tokens: 16 };
}

async function canCallModel(settings: { baseUrl: string; allowedBaseUrls: { url: string; sendKey: boolean }[] }) {
  const match = matchAllowedUrl(settings.baseUrl, settings.allowedBaseUrls);
  return Boolean(process.env.RUNNER_API_KEY?.trim()) || !match.sendKey;
}

async function callOpenAi(
  settings: { baseUrl: string; model: string; allowedBaseUrls: { url: string; sendKey: boolean }[] },
  state: RunState,
  payload: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const match = matchAllowedUrl(settings.baseUrl, settings.allowedBaseUrls);
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (match.sendKey) {
    const key = process.env.RUNNER_API_KEY?.trim();
    if (!key) throw new Error("RUNNER_API_KEY is not configured");
    headers.authorization = `Bearer ${key}`;
  }
  await writeAudit({
    actorKind: "runner",
    action: "runner.key_use",
    target: match.url,
    detail: { sendKey: match.sendKey, host: match.url },
  });
  const response = await fetchAllowListed(`${match.url}/chat/completions`, headers, runnerAllowList(settings as never), {
      model: settings.model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You run one Flow Builder node. Reply with JSON only. For a decision return {branch, reason}. For a step return {summary, tools:[{name,args}], askHuman}. Use only these tools: vault_search, vault_read, consult_manual, write_staging_note, ask_human, fetch_link, http_request, shell, mcp_call. Do not invent results.",
        },
        {
          role: "user",
          content: JSON.stringify({
            goal: state.goal,
            context: state.context,
            evidence: state.evidence.slice(-8),
            lessons: state.lessonsUsed,
            payload,
          }),
        },
      ],
    });
  if (!response.ok) throw new Error(`Model request failed (${response.status})`);
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[]; usage?: { total_tokens?: number } };
  const content = body.choices?.[0]?.message?.content || "{}";
  const parsed = JSON.parse(content) as Record<string, unknown>;
  parsed.tokens = body.usage?.total_tokens || 40;
  return parsed;
}

async function fetchAllowListed(
  url: string,
  headers: Record<string, string>,
  allowList: { url: string; sendKey: boolean }[],
  body: unknown,
): Promise<Response> {
  const response = await fetch(url, {
    method: "POST",
    redirect: "manual",
    headers,
    body: JSON.stringify(body),
  });
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location") || "";
    if (!redirectAllowed(location, url, allowList)) {
      throw new Error("Model redirect left the allow-list");
    }
    throw new Error("Model redirects are blocked");
  }
  return response;
}
