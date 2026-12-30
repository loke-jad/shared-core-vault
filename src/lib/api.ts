import { sql } from "./db";
import { AppError, jsonError } from "./errors";
import { newId } from "./ids";
import { rateLimit } from "./rate-limit";
import { resolveActor, requireAdmin, requireScope, listUsers, updateUser, type Actor } from "./users";
import { getServerSettings, getUserPrefs, saveUserPrefs, updateServerSettings } from "./settings";
import {
  createAnnotation,
  createPersonalNote,
  deleteAnnotation,
  deletePersonalNote,
  flaggedAnnotationsForRelease,
  getAnnotation,
  listAnnotations,
  listByFolder,
  listByTag,
  listPersonal,
  readCoreNote,
  readPersonalRendered,
  revertAudit,
  searchVault,
  updateAnnotation,
  updatePersonalNote,
  vaultIndex,
} from "./overlay";
import { currentRelease, diffReleases, listDiskReleases, loadRelease, publishRelease, readDiskRelease, setNoteStatus } from "./core";
import { createToken, listTokens, revokeToken } from "./tokens";
import { createStaging, listAllStaging, listStaging, reviewStaging } from "./staging";
import { latestReports, runHousekeeping } from "./housekeeping";
import { exportVault } from "./export";
import { createWebhook, deleteWebhook, dispatchWebhooks, listWebhooks } from "./webhooks";
import { healthStatus } from "./health";
import { consultManual } from "./manuals";
import {
  addLesson,
  answerRun,
  approveRun,
  cancelRun,
  continueRun,
  getRun,
  listLessons,
  listRuns,
  pauseRun,
  resumeRun,
  runnerUsage,
  startRun,
} from "./runner/store";
import { getRunnerSettings, saveRunnerSettings } from "./runner/settings";
import { listAudit } from "./audit";
import { openApiSpec } from "./openapi";
import { listReleases, overlaySnapshot, releaseArchive, releaseManifest, syncOverlay } from "./sync";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "private, no-store" } });
}

async function streamRunEvents(userId: string, id: string) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let last = "";
      for (let i = 0; i < 80; i++) {
        const run = await getRun(userId, id);
        const payload = JSON.stringify({
          id: run.id,
          status: run.status,
          steps: run.steps,
          current: run.current,
          pending: run.pending,
        });
        if (payload !== last) {
          controller.enqueue(encoder.encode(`event: progress\ndata: ${payload}\n\n`));
          last = payload;
        }
        if (["completed", "failed", "cancelled", "waiting_human", "waiting_approval", "paused"].includes(run.status)) break;
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    headers: { "content-type": "text/event-stream", "cache-control": "private, no-store" },
  });
}

async function readJson(request: Request) {
  const text = await request.text();
  if (!text) return {};
  if (text.length > 250000) throw new AppError(400, "invalid_request", "Request too large");
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new AppError(400, "invalid_json", "Invalid JSON");
  }
}

function paginate<T>(items: T[], url: URL) {
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 50), 1), 100);
  const offset = Math.max(Number(url.searchParams.get("offset") || 0), 0);
  return { items: items.slice(offset, offset + limit), total: items.length, limit, offset };
}

export async function handleApi(request: Request, path: string[]): Promise<Response> {
  const requestId = newId();
  try {
    const url = new URL(request.url);
    if (path[0] === "openapi.json" && request.method === "GET") return json(openApiSpec);
    if (path[0] === "health" && request.method === "GET") {
      const status = await healthStatus();
      return json({ ok: status.ok });
    }

    const actor = await resolveActor(request);
    rateLimit(`${actor.user.id}:${actor.tokenId || "session"}`, actor.kind === "token" ? 60 : 120);
    const method = request.method.toUpperCase();
    const route = path.join("/");

    if (method === "GET" && route === "me") {
      requireScope(actor, "read");
      return json({
        id: actor.user.id,
        name: actor.user.name,
        email: actor.user.email,
        role: actor.user.role,
        status: actor.user.status,
        scopes: actor.scopes,
        kind: actor.kind,
      });
    }

    if (method === "GET" && route === "vault") {
      requireScope(actor, "read:core");
      return json(await vaultIndex(actor));
    }

    if (method === "GET" && route === "manuals/consult") {
      requireScope(actor, "read");
      return json(await consultManual(url.searchParams.get("domain_key") || "", url.searchParams.get("q") || ""));
    }

    if (method === "GET" && route === "bundles") {
      requireScope(actor, "read");
      const release = await currentRelease();
      const items = Object.keys(release.files)
        .filter((file) => file.startsWith("_Attachments/bundles/") && file.endsWith(".flow.json"))
        .map((file) => ({ name: file.split("/").pop(), path: file }));
      return json({ items });
    }

    if (method === "GET" && path[0] === "bundles" && path[1]) {
      requireScope(actor, "read");
      const release = await currentRelease();
      const name = path[1];
      if (!/^[A-Za-z0-9._-]+\.flow\.json$/.test(name)) throw new AppError(400, "invalid_request", "Invalid bundle name");
      const file = `_Attachments/bundles/${name}`;
      const content = release.files[file];
      if (!content) throw new AppError(404, "not_found", "Bundle not found");
      return new Response(content, {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "content-disposition": `attachment; filename="${name}"`,
          "cache-control": "private, no-store",
        },
      });
    }

    if (method === "GET" && path[0] === "notes" && path[1] && path[2] === "flow") {
      requireScope(actor, "read:core");
      const release = await currentRelease();
      const note = release.manifest.notes[path[1]];
      if (!note) throw new AppError(404, "not_found", "Flow not found");
      return json(JSON.parse(release.files[note.flow] || "{}"));
    }

    if (method === "GET" && path[0] === "notes" && path[1]) {
      requireScope(actor, "read:core");
      return json(await readCoreNote(actor, path[1]));
    }

    if (method === "GET" && route === "search") {
      requireScope(actor, "read");
      return json(await searchVault(actor, url.searchParams.get("q") || ""));
    }

    if (method === "GET" && route === "tags") {
      requireScope(actor, "read");
      return json(await listByTag(actor, url.searchParams.get("tag") || ""));
    }

    if (method === "GET" && route === "folders") {
      requireScope(actor, "read");
      return json(await listByFolder(actor, url.searchParams.get("folder") || ""));
    }

    if (route === "personal" && method === "GET") {
      requireScope(actor, "read:overlay");
      return json(paginate(await listPersonal(actor.user.id), url));
    }
    if (route === "personal" && method === "POST") {
      requireScope(actor, "write:overlay");
      const body = await readJson(request);
      const note = await createPersonalNote(actor, { title: body.title, body: body.body, folder: body.folder, tags: body.tags });
      await dispatchWebhooks(actor.user.id, "note.changed", { id: note.id, action: "create" });
      return json(note);
    }
    if (path[0] === "personal" && path[1] && method === "GET") {
      requireScope(actor, "read:overlay");
      return json(await readPersonalRendered(actor, path[1]));
    }
    if (path[0] === "personal" && path[1] && method === "PATCH") {
      requireScope(actor, "write:overlay");
      const note = await updatePersonalNote(actor, path[1], await readJson(request));
      await dispatchWebhooks(actor.user.id, "note.changed", { id: note.id, action: "update" });
      return json(note);
    }
    if (path[0] === "personal" && path[1] && method === "DELETE") {
      requireScope(actor, "write:overlay");
      const result = await deletePersonalNote(actor, path[1]);
      await dispatchWebhooks(actor.user.id, "note.changed", { id: path[1], action: "delete" });
      return json(result);
    }

    if (route === "annotations" && method === "GET") {
      requireScope(actor, "read:overlay");
      return json({ items: await listAnnotations(actor.user.id, url.searchParams.get("target") || undefined) });
    }
    if (route === "annotations" && method === "POST") {
      requireScope(actor, "write:overlay");
      const payload = await readJson(request);
      return json(await createAnnotation(actor, { target: payload.target, body: payload.body }));
    }
    if (path[0] === "annotations" && path[1] && method === "GET") {
      requireScope(actor, "read:overlay");
      return json(await getAnnotation(actor.user.id, path[1]));
    }
    if (path[0] === "annotations" && path[1] && method === "PATCH") {
      requireScope(actor, "write:overlay");
      const body = await readJson(request);
      return json(await updateAnnotation(actor, path[1], body.body));
    }
    if (path[0] === "annotations" && path[1] && method === "DELETE") {
      requireScope(actor, "write:overlay");
      return json(await deleteAnnotation(actor, path[1]));
    }

    if (method === "GET" && route === "export") {
      requireScope(actor, "read");
      const zip = await exportVault(actor.user.id);
      return new Response(new Uint8Array(zip), {
        headers: {
          "content-type": "application/zip",
          "content-disposition": 'attachment; filename="shared-core-vault.zip"',
          "cache-control": "private, no-store",
        },
      });
    }

    if (route === "prefs" && method === "GET") {
      requireScope(actor, "read");
      return json(await getUserPrefs(actor.user.id));
    }
    if (route === "prefs" && method === "PUT") {
      requireScope(actor, "write");
      return json(await saveUserPrefs(actor.user.id, await readJson(request)));
    }

    if (route === "tokens" && method === "GET") {
      requireScope(actor, "read");
      return json({ items: await listTokens(actor.user.id) });
    }
    if (route === "tokens" && method === "POST") {
      requireScope(actor, "write");
      if (actor.kind === "token") throw new AppError(403, "forbidden", "Create tokens from a signed-in session");
      const body = await readJson(request);
      const scopes = Array.isArray(body.scopes) ? body.scopes.map(String) : ["read"];
      return json(await createToken(actor.user, String(body.name || "API token"), scopes, actor.kind, body.expires_at ? String(body.expires_at) : null));
    }
    if (path[0] === "tokens" && path[1] && method === "DELETE") {
      requireScope(actor, "write");
      return json(await revokeToken(actor.user.id, path[1], actor.kind));
    }

    if (route === "staging" && method === "GET") {
      requireScope(actor, "read");
      return json({ items: await listStaging(actor.user.id) });
    }
    if (route === "staging" && method === "POST") {
      requireScope(actor, "write-staging");
      const body = await readJson(request);
      const kind = body.kind === "annotation" || body.kind === "core_proposal" ? body.kind : "note";
      return json(await createStaging(actor, kind, (body.payload as Record<string, unknown>) || body));
    }
    if (path[0] === "staging" && path[1] && path[2] === "review" && method === "POST") {
      requireScope(actor, "write");
      const body = await readJson(request);
      const decision = body.decision === "reject" || body.decision === "revise" ? body.decision : "promote";
      return json(await reviewStaging(actor, path[1], decision, String(body.note || "")));
    }

    if (route === "webhooks" && method === "GET") {
      requireScope(actor, "read");
      return json({ items: await listWebhooks(actor.user.id) });
    }
    if (route === "webhooks" && method === "POST") {
      requireScope(actor, "write");
      const body = await readJson(request);
      return json(await createWebhook(actor.user.id, String(body.url || ""), Array.isArray(body.events) ? body.events.map(String) : []));
    }
    if (path[0] === "webhooks" && path[1] && method === "DELETE") {
      requireScope(actor, "write");
      return json(await deleteWebhook(actor.user.id, path[1]));
    }

    if (path[0] === "audit" && path[1] && path[2] === "revert" && method === "POST") {
      requireScope(actor, "write");
      return json(await revertAudit(actor, path[1]));
    }

    if (route === "runs" && method === "GET") {
      requireScope(actor, "run:flows");
      return json({ items: await listRuns(actor.user.id) });
    }
    if (route === "runs" && method === "POST") {
      requireScope(actor, "run:flows");
      const body = await readJson(request);
      return json(
        await startRun(actor, {
          noteId: String(body.note_id || ""),
          flowName: body.flow_name ? String(body.flow_name) : undefined,
          goal: String(body.goal || ""),
          context: String(body.context || ""),
          choices: (body.choices as Record<string, string[] | string>) || undefined,
          flow: body.flow,
          startNode: body.start_node ? String(body.start_node) : body.node_id ? String(body.node_id) : undefined,
          budget: body,
        }),
      );
    }
    if (path[0] === "runs" && path[1] && method === "GET" && !path[2]) {
      requireScope(actor, "run:flows");
      return json(await getRun(actor.user.id, path[1]));
    }
    if (path[0] === "runs" && path[1] && path[2] === "events" && method === "GET") {
      requireScope(actor, "run:flows");
      return streamRunEvents(actor.user.id, path[1]);
    }
    if (path[0] === "runs" && path[1] && path[2] === "transcript" && method === "GET") {
      requireScope(actor, "run:flows");
      const run = await getRun(actor.user.id, path[1]);
      return json({ id: run.id, status: run.status, transcript: run.transcript });
    }
    if (path[0] === "runs" && path[1] && path[2] === "report" && method === "GET") {
      requireScope(actor, "run:flows");
      const run = await getRun(actor.user.id, path[1]);
      return json({ id: run.id, status: run.status, report: run.report, report_note_id: run.report_note_id });
    }
    if (path[0] === "runs" && path[1] && path[2] === "pause" && method === "POST") {
      requireScope(actor, "run:flows");
      return json(await pauseRun(actor, path[1]));
    }
    if (path[0] === "runs" && path[1] && path[2] === "resume" && method === "POST") {
      requireScope(actor, "run:flows");
      const body = await readJson(request).catch(() => ({}));
      return json(await resumeRun(actor, path[1], body));
    }
    if (path[0] === "runs" && path[1] && path[2] === "cancel" && method === "POST") {
      requireScope(actor, "run:flows");
      return json(await cancelRun(actor, path[1]));
    }
    if (path[0] === "runs" && path[1] && path[2] === "tick" && method === "POST") {
      requireScope(actor, "run:flows");
      return json(await continueRun(actor, path[1]));
    }
    if (path[0] === "runs" && path[1] && path[2] === "answer" && method === "POST") {
      requireScope(actor, "run:flows");
      const body = await readJson(request);
      return json(await answerRun(actor, path[1], String(body.answer || ""), body.done !== false));
    }
    if (path[0] === "runs" && path[1] && path[2] === "approve" && method === "POST") {
      requireScope(actor, "run:flows");
      const body = await readJson(request);
      return json(await approveRun(actor, path[1], body.approve !== false));
    }
    if (route === "lessons" && method === "GET") {
      requireScope(actor, "read");
      return json({ items: await listLessons(actor.user.id, url.searchParams.get("flow_key") || undefined) });
    }
    if (route === "lessons" && method === "POST") {
      requireScope(actor, "write");
      const body = await readJson(request);
      return json(await addLesson(actor, String(body.flow_key || ""), String(body.body || ""), String(body.kind || "correction")));
    }

    if (route === "releases" && method === "GET") {
      requireScope(actor, "read:core");
      return json(await listReleases());
    }
    if (path[0] === "releases" && path[1] && path[2] === "manifest" && method === "GET") {
      requireScope(actor, "read:core");
      const manifest = await releaseManifest(path[1]);
      const inm = request.headers.get("if-none-match");
      if (inm && inm === manifest.etag) return new Response(null, { status: 304, headers: { etag: manifest.etag, "cache-control": "private, no-store" } });
      return Response.json(manifest, { headers: { etag: manifest.etag, "cache-control": "private, no-store" } });
    }
    if (path[0] === "releases" && path[1] && (path[2] === "archive" || path[2] === "zip") && method === "GET") {
      requireScope(actor, "read:core");
      const archive = await releaseArchive(path[1]);
      const inm = request.headers.get("if-none-match");
      if (inm && inm === archive.etag) return new Response(null, { status: 304, headers: { etag: archive.etag, "cache-control": "private, no-store" } });
      return new Response(new Uint8Array(archive.zip), {
        headers: {
          "content-type": "application/zip",
          "content-disposition": `attachment; filename="core-${path[1]}.zip"`,
          etag: archive.etag,
          "cache-control": "private, no-store",
        },
      });
    }
    if (route === "sync/overlay" && method === "GET") {
      requireScope(actor, "read:overlay");
      return json(await overlaySnapshot(actor.user.id));
    }
    if (route === "sync/overlay" && method === "POST") {
      requireScope(actor, "write:overlay");
      return json(await syncOverlay(actor, await readJson(request)));
    }

    if (method === "DELETE" && route === "account") {
      requireScope(actor, "write");
      await sql(`DELETE FROM personal_notes WHERE user_id = $1`, [actor.user.id]);
      await sql(`DELETE FROM annotations WHERE user_id = $1`, [actor.user.id]);
      await sql(`DELETE FROM staging_items WHERE user_id = $1`, [actor.user.id]);
      await sql(`DELETE FROM api_tokens WHERE user_id = $1`, [actor.user.id]);
      await sql(`DELETE FROM webhooks WHERE user_id = $1`, [actor.user.id]);
      await sql(`DELETE FROM user_prefs WHERE user_id = $1`, [actor.user.id]);
      await sql(`DELETE FROM runner_lessons WHERE user_id = $1`, [actor.user.id]);
      await sql(`DELETE FROM runner_runs WHERE user_id = $1`, [actor.user.id]);
      await sql(`DELETE FROM runner_usage WHERE user_id = $1`, [actor.user.id]);
      await sql(`UPDATE users SET status = 'suspended', email = '', name = 'Deleted reader' WHERE id = $1`, [actor.user.id]);
      return json({ deleted: true });
    }

    if (path[0] === "admin") {
      requireAdmin(actor);
      return await handleAdmin(actor, request, path.slice(1), url, method);
    }

    throw new AppError(404, "not_found", "Unknown endpoint");
  } catch (error) {
    return jsonError(error, requestId);
  }
}

async function handleAdmin(actor: Actor, request: Request, path: string[], url: URL, method: string) {
  const route = path.join("/");
  if (method === "GET" && route === "settings") return json(await getServerSettings());
  if (method === "PUT" && route === "settings") return json(await updateServerSettings(await readJson(request)));
  if (method === "GET" && route === "users") {
    const users = await listUsers();
    const usage = [];
    for (const user of users) {
      const notes = await listPersonal(user.id);
      const anns = await listAnnotations(user.id);
      usage.push({ ...user, usage: { notes: notes.length, annotations: anns.length } });
    }
    return json({ items: usage });
  }
  if (path[0] === "users" && path[1] && method === "PATCH") {
    return json(await updateUser(path[1], await readJson(request)));
  }
  if (method === "GET" && route === "releases") {
    const disk = await listDiskReleases();
    const imported = await sql<{ version: string; imported_at: string }>(`SELECT version, imported_at FROM core_releases ORDER BY version`);
    const current = (await currentRelease()).version;
    return json({ current, disk, imported });
  }
  if (path[0] === "releases" && path[1] === "import" && method === "POST") {
    const body = await readJson(request);
    const version = String(body.version || "");
    const { importRelease } = await import("./core");
    await importRelease(await readDiskRelease(version));
    return json({ imported: version });
  }
  if (path[0] === "releases" && path[1] && path[2] === "diff" && method === "GET") {
    const current = await currentRelease();
    const otherVersion = path[1];
    let other;
    try {
      other = await loadRelease(otherVersion);
    } catch {
      other = await readDiskRelease(otherVersion);
    }
    return json({ from: current.version, to: other.version, files: diffReleases(current, other) });
  }
  if (path[0] === "releases" && path[1] && path[2] === "impact" && method === "GET") {
    return json({ items: await flaggedAnnotationsForRelease(path[1]) });
  }
  if (path[0] === "releases" && path[1] && path[2] === "publish" && method === "POST") {
    return json({ version: (await publishRelease(path[1])).version });
  }
  if (method === "GET" && route === "audit") {
    return json({ items: await listAudit(Number(url.searchParams.get("limit") || 50), url.searchParams.get("cursor") || undefined) });
  }
  if (method === "GET" && route === "health") return json(await healthStatus());
  if (method === "GET" && route === "review") {
    const release = await currentRelease();
    const statuses = await sql<{ note_id: string; status: string; reviewed_by: string }>(
      `SELECT note_id, status, reviewed_by FROM core_note_status`,
    );
    const notes = Object.entries(release.manifest.notes).map(([id, n]) => ({
      id,
      title: n.title,
      group: n.group,
      status: statuses.find((s) => s.note_id === id)?.status || "staged",
      reviewed_by: statuses.find((s) => s.note_id === id)?.reviewed_by || "",
    }));
    return json({ notes, staging: await listAllStaging("staged") });
  }
  if (path[0] === "review" && path[1] && method === "POST") {
    const body = await readJson(request);
    const status = body.status === "published" ? "published" : "staged";
    await setNoteStatus(path[1], status, actor.user.name || actor.user.id);
    return json({ id: path[1], status });
  }
  if (method === "POST" && route === "housekeeping") {
    const body = await readJson(request);
    return json(await runHousekeeping(String(body.kind || "all"), actor.user.id));
  }
  if (method === "GET" && route === "housekeeping") {
    return json({ items: await latestReports() });
  }
  if (method === "GET" && route === "runner") {
    const settings = await getRunnerSettings();
    return json({ ...settings, keyConfigured: Boolean(process.env.RUNNER_API_KEY?.trim()), usage: await runnerUsage() });
  }
  if (method === "PUT" && route === "runner") {
    return json(await saveRunnerSettings(await readJson(request)));
  }
  throw new AppError(404, "not_found", "Unknown admin endpoint");
}
