import { sql, sqlOne } from "./db";
import { AppError } from "./errors";
import { newId } from "./ids";
import { currentRelease, noteHash } from "./core";
import { parseFrontmatter } from "./frontmatter";
import { extractWikilinks, renderMarkdown, type LinkIndex } from "./markdown";
import { hybridSearch, keywordSearch, type SearchDoc } from "./search";
import { getServerSettings, getUserPrefs } from "./settings";
import { writeAudit } from "./audit";
import { parseJson, type Actor, type User } from "./users";

export type PersonalNote = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  folder: string;
  tags: string[];
  status: string;
  source: string;
  version: number;
  created_at: string;
  updated_at: string;
};

export type Annotation = {
  id: string;
  user_id: string;
  target: string;
  body: string;
  base_hash: string;
  base_version: string;
  status: string;
  source: string;
  version: number;
  created_at: string;
  updated_at: string;
  review: "unchanged" | "changed" | "missing";
};

function asNote(row: Record<string, unknown>): PersonalNote {
  return {
    ...(row as unknown as PersonalNote),
    tags: parseJson<string[]>(row.tags, []),
  };
}

export async function reviewState(target: string, baseHash: string): Promise<Annotation["review"]> {
  const release = await currentRelease();
  const hash = noteHash(release, target);
  if (!hash) return "missing";
  return hash === baseHash ? "unchanged" : "changed";
}

async function asAnnotation(row: Record<string, unknown>): Promise<Annotation> {
  const ann = row as unknown as Annotation;
  return { ...ann, review: await reviewState(ann.target, ann.base_hash) };
}

export async function listPersonal(userId: string): Promise<PersonalNote[]> {
  const rows = await sql<Record<string, unknown>>(
    `SELECT * FROM personal_notes WHERE user_id = $1 ORDER BY updated_at DESC`,
    [userId],
  );
  return rows.map(asNote);
}

export async function listAnnotations(userId: string, target?: string): Promise<Annotation[]> {
  const rows = target
    ? await sql<Record<string, unknown>>(
        `SELECT * FROM annotations WHERE user_id = $1 AND target = $2 ORDER BY created_at ASC`,
        [userId, target],
      )
    : await sql<Record<string, unknown>>(`SELECT * FROM annotations WHERE user_id = $1 ORDER BY created_at ASC`, [
        userId,
      ]);
  return Promise.all(rows.map(asAnnotation));
}

export async function getPersonal(userId: string, id: string): Promise<PersonalNote> {
  const row = await sqlOne<Record<string, unknown>>(`SELECT * FROM personal_notes WHERE id = $1 AND user_id = $2`, [
    id,
    userId,
  ]);
  if (!row) throw new AppError(404, "not_found", "Note not found");
  return asNote(row);
}

export async function getAnnotation(userId: string, id: string): Promise<Annotation> {
  const row = await sqlOne<Record<string, unknown>>(`SELECT * FROM annotations WHERE id = $1 AND user_id = $2`, [
    id,
    userId,
  ]);
  if (!row) throw new AppError(404, "not_found", "Annotation not found");
  return asAnnotation(row);
}

async function assertQuota(user: User) {
  const notes = await sqlOne<{ n: number }>(`SELECT COUNT(*)::int AS n FROM personal_notes WHERE user_id = $1`, [user.id]);
  const anns = await sqlOne<{ n: number }>(`SELECT COUNT(*)::int AS n FROM annotations WHERE user_id = $1`, [user.id]);
  if (Number(notes?.n ?? 0) + Number(anns?.n ?? 0) >= user.quota_notes) {
    throw new AppError(429, "quota_exceeded", "Note quota reached");
  }
}

function requireText(value: unknown, name: string, limit: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > limit) {
    throw new AppError(400, "invalid_request", `${name} must be nonempty text of at most ${limit} characters`);
  }
  return value;
}

export async function createPersonalNote(
  actor: Actor,
  input: { title: unknown; body: unknown; folder?: unknown; tags?: unknown; status?: string; source?: string },
) {
  const settings = await getServerSettings();
  await assertQuota(actor.user);
  const title = requireText(input.title, "title", 200);
  const body = requireText(input.body, "body", settings.quotas.bodyChars);
  const folder = typeof input.folder === "string" && input.folder.trim() ? input.folder.trim().slice(0, 120) : "Personal";
  const tags = Array.isArray(input.tags) ? input.tags.filter((t) => typeof t === "string").slice(0, 20) : [];
  const id = newId();
  await sql(
    `INSERT INTO personal_notes (id, user_id, title, body, folder, tags, status, source)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)`,
    [id, actor.user.id, title, body, folder, JSON.stringify(tags), input.status || "published", input.source || "human"],
  );
  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: "note.create",
    target: id,
    revertPayload: { type: "note.delete", id },
  });
  return getPersonal(actor.user.id, id);
}

export async function updatePersonalNote(
  actor: Actor,
  id: string,
  input: { title?: unknown; body?: unknown; folder?: unknown; tags?: unknown },
) {
  const current = await getPersonal(actor.user.id, id);
  const settings = await getServerSettings();
  const title = input.title === undefined ? current.title : requireText(input.title, "title", 200);
  const body = input.body === undefined ? current.body : requireText(input.body, "body", settings.quotas.bodyChars);
  const folder =
    input.folder === undefined
      ? current.folder
      : typeof input.folder === "string" && input.folder.trim()
        ? input.folder.trim().slice(0, 120)
        : current.folder;
  const tags = Array.isArray(input.tags) ? input.tags.filter((t) => typeof t === "string").slice(0, 20) : current.tags;
  await sql(
    `UPDATE personal_notes SET title = $3, body = $4, folder = $5, tags = $6::jsonb, version = version + 1, updated_at = now()
     WHERE id = $1 AND user_id = $2`,
    [id, actor.user.id, title, body, folder, JSON.stringify(tags)],
  );
  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: "note.update",
    target: id,
    revertPayload: { type: "note.restore", note: current },
  });
  return getPersonal(actor.user.id, id);
}

export async function deletePersonalNote(actor: Actor, id: string) {
  const current = await getPersonal(actor.user.id, id);
  await sql(`DELETE FROM personal_notes WHERE id = $1 AND user_id = $2`, [id, actor.user.id]);
  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: "note.delete",
    target: id,
    revertPayload: { type: "note.restore", note: current },
  });
  return { deleted: id };
}

export async function createAnnotation(
  actor: Actor,
  input: { target: unknown; body: unknown; status?: string; source?: string },
) {
  const settings = await getServerSettings();
  await assertQuota(actor.user);
  const target = requireText(input.target, "target", 200);
  const body = requireText(input.body, "body", settings.quotas.bodyChars);
  const release = await currentRelease();
  const hash = noteHash(release, target);
  if (!hash) throw new AppError(404, "not_found", "Core note not found");
  const id = newId();
  await sql(
    `INSERT INTO annotations (id, user_id, target, body, base_hash, base_version, status, source)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, actor.user.id, target, body, hash, release.version, input.status || "published", input.source || "human"],
  );
  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: "annotation.create",
    target: id,
    revertPayload: { type: "annotation.delete", id },
  });
  return getAnnotation(actor.user.id, id);
}

export async function updateAnnotation(actor: Actor, id: string, body: unknown) {
  const current = await getAnnotation(actor.user.id, id);
  const settings = await getServerSettings();
  const next = requireText(body, "body", settings.quotas.bodyChars);
  const release = await currentRelease();
  const hash = noteHash(release, current.target) || current.base_hash;
  await sql(
    `UPDATE annotations SET body = $3, base_hash = $4, base_version = $5, version = version + 1, updated_at = now()
     WHERE id = $1 AND user_id = $2`,
    [id, actor.user.id, next, hash, release.version],
  );
  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: "annotation.update",
    target: id,
    revertPayload: { type: "annotation.restore", annotation: current },
  });
  return getAnnotation(actor.user.id, id);
}

export async function deleteAnnotation(actor: Actor, id: string) {
  const current = await getAnnotation(actor.user.id, id);
  await sql(`DELETE FROM annotations WHERE id = $1 AND user_id = $2`, [id, actor.user.id]);
  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: "annotation.delete",
    target: id,
    revertPayload: { type: "annotation.restore", annotation: current },
  });
  return { deleted: id };
}

export async function revertAudit(actor: Actor, auditId: string) {
  const row = await sqlOne<{ actor_user_id: string; revert_payload: unknown }>(
    `SELECT actor_user_id, revert_payload FROM audit_log WHERE id = $1`,
    [auditId],
  );
  if (!row?.revert_payload) throw new AppError(404, "not_found", "Nothing to revert");
  if (row.actor_user_id !== actor.user.id && actor.user.role !== "admin") {
    throw new AppError(403, "forbidden", "You can only revert your own changes");
  }
  const payload = parseJson<{ type: string; id?: string; note?: PersonalNote; annotation?: Annotation }>(
    row.revert_payload,
    { type: "" },
  );
  if (payload.type === "note.delete" && payload.id) {
    await sql(`DELETE FROM personal_notes WHERE id = $1 AND user_id = $2`, [payload.id, row.actor_user_id]);
  } else if (payload.type === "note.restore" && payload.note) {
    const n = payload.note;
    await sql(
      `INSERT INTO personal_notes (id, user_id, title, body, folder, tags, status, source, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10)
       ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, body = EXCLUDED.body, folder = EXCLUDED.folder,
         tags = EXCLUDED.tags, status = EXCLUDED.status, updated_at = now()`,
      [n.id, n.user_id, n.title, n.body, n.folder, JSON.stringify(n.tags), n.status, n.source, n.created_at, n.updated_at],
    );
  } else if (payload.type === "annotation.delete" && payload.id) {
    await sql(`DELETE FROM annotations WHERE id = $1 AND user_id = $2`, [payload.id, row.actor_user_id]);
  } else if (payload.type === "annotation.restore" && payload.annotation) {
    const a = payload.annotation;
    await sql(
      `INSERT INTO annotations (id, user_id, target, body, base_hash, base_version, status, source, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (id) DO UPDATE SET body = EXCLUDED.body, base_hash = EXCLUDED.base_hash, updated_at = now()`,
      [a.id, a.user_id, a.target, a.body, a.base_hash, a.base_version, a.status, a.source, a.created_at, a.updated_at],
    );
  } else {
    throw new AppError(400, "cannot_revert", "This action cannot be reverted");
  }
  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: "audit.revert",
    target: auditId,
  });
  return { reverted: auditId };
}

function linkIndex(releaseNotes: { id: string; path: string; title: string }[], personal: PersonalNote[]): LinkIndex {
  const byPath = new Map<string, { href: string; title: string }>();
  const byId = new Map<string, { href: string; title: string }>();
  byPath.set("Home", { href: "/", title: "Home" });
  for (const note of releaseNotes) {
    const path = note.path.replace(/\.md$/, "");
    const hit = { href: `/n/${note.id}`, title: note.title };
    byPath.set(path, hit);
    byPath.set(note.path, hit);
    byId.set(note.id, hit);
  }
  for (const note of personal) {
    const hit = { href: `/p/${note.id}`, title: note.title };
    byId.set(note.id, hit);
    byPath.set(`Personal/${note.id}`, hit);
  }
  return { byPath, byId };
}

export async function vaultIndex(actor: Actor) {
  const release = await currentRelease();
  const prefs = await getUserPrefs(actor.user.id);
  const hidden = new Set(prefs.hiddenCollections || []);
  const statuses = await sql<{ note_id: string; status: string }>(`SELECT note_id, status FROM core_note_status`);
  const statusMap = Object.fromEntries(statuses.map((s) => [s.note_id, s.status]));
  const core = Object.entries(release.manifest.notes)
    .filter(([, n]) => !hidden.has(n.group))
    .map(([id, n]) => ({
      id,
      title: n.title,
      group: n.group,
      path: n.path,
      related: n.related,
      status: statusMap[id] || "staged",
      hash: release.manifest.files[n.path],
    }));
  const personal = await listPersonal(actor.user.id);
  const annotations = await listAnnotations(actor.user.id);
  return {
    version: release.version,
    home: release.files["Home.md"] || "",
    core,
    personal,
    annotations,
    collections: [...new Set(Object.values(release.manifest.notes).map((n) => n.group))],
    bundles: Object.keys(release.files)
      .filter((file) => file.startsWith("_Attachments/bundles/") && file.endsWith(".flow.json"))
      .map((file) => ({ name: file.split("/").pop(), path: file })),
  };
}

export async function readCoreNote(actor: Actor, id: string) {
  const release = await currentRelease();
  const note = release.manifest.notes[id];
  if (!note) throw new AppError(404, "not_found", "Note not found");
  const content = release.files[note.path];
  const { meta, body: rawBody } = parseFrontmatter(content);
  const body = rawBody.replace(/```mermaid[\s\S]*?```/g, "_Flowchart available on the Flow tab._");
  const personal = await listPersonal(actor.user.id);
  const html = renderMarkdown(
    body,
    linkIndex(
      Object.entries(release.manifest.notes).map(([nid, n]) => ({ id: nid, path: n.path, title: n.title })),
      personal,
    ),
  );
  const annotations = await listAnnotations(actor.user.id, id);
  const backlinks = await findBacklinks(actor, id, note.path);
  const statusRow = await sqlOne<{ status: string; reviewed_by: string }>(
    `SELECT status, reviewed_by FROM core_note_status WHERE note_id = $1`,
    [id],
  );
  return {
    id,
    title: note.title,
    group: note.group,
    path: note.path,
    flow: note.flow,
    related: (note.related || []).filter((rel) => rel !== id && release.manifest.notes[rel]),
    hash: release.manifest.files[note.path],
    version: release.version,
    status: statusRow?.status || String(meta.status || "staged"),
    reviewed_by: statusRow?.reviewed_by || "",
    meta,
    content,
    body,
    html,
    tags: Array.isArray(meta.tags) ? meta.tags : [],
    annotations,
    backlinks,
  };
}

async function findBacklinks(actor: Actor, id: string, notePath: string) {
  const release = await currentRelease();
  const needle = [id, notePath.replace(/\.md$/, ""), notePath];
  const hits: { id: string; title: string; layer: string; href: string }[] = [];
  for (const [nid, n] of Object.entries(release.manifest.notes)) {
    if (nid === id) continue;
    const text = release.files[n.path] || "";
    const links = extractWikilinks(text);
    const relatedHit = (n.related || []).includes(id);
    if (relatedHit || links.some((l) => needle.includes(l) || needle.includes(l.replace(/\.md$/, "")))) {
      hits.push({ id: nid, title: n.title, layer: "core", href: `/n/${nid}` });
    }
  }
  for (const p of await listPersonal(actor.user.id)) {
    const links = extractWikilinks(p.body);
    if (links.some((l) => needle.includes(l) || l === id)) {
      hits.push({ id: p.id, title: p.title, layer: "personal", href: `/p/${p.id}` });
    }
  }
  return hits;
}

export async function readPersonalRendered(actor: Actor, id: string) {
  const note = await getPersonal(actor.user.id, id);
  const release = await currentRelease();
  const personal = await listPersonal(actor.user.id);
  const html = renderMarkdown(
    note.body,
    linkIndex(
      Object.entries(release.manifest.notes).map(([nid, n]) => ({ id: nid, path: n.path, title: n.title })),
      personal,
    ),
  );
  return { ...note, html };
}

export async function searchVault(actor: Actor, query: string) {
  if (query.length > 500) throw new AppError(400, "invalid_request", "Query too long");
  const settings = await getServerSettings();
  const prefs = await getUserPrefs(actor.user.id);
  const hidden = new Set(prefs.hiddenCollections || []);
  const release = await currentRelease();
  const docs: SearchDoc[] = [];
  for (const [id, n] of Object.entries(release.manifest.notes)) {
    if (hidden.has(n.group)) continue;
    const raw = release.files[n.path] || "";
    docs.push({ id, layer: "core", title: n.title, body: parseFrontmatter(raw).body, tags: [n.group, "playbook"] });
  }
  for (const p of await listPersonal(actor.user.id)) {
    docs.push({ id: p.id, layer: "personal", title: p.title, body: p.body, tags: p.tags });
  }
  for (const a of await listAnnotations(actor.user.id)) {
    docs.push({ id: a.id, layer: "annotation", title: `Annotation on ${a.target}`, body: a.body });
  }
  const mode = settings.features.semanticSearch && settings.search.mode === "hybrid" ? "hybrid" : "keyword";
  const results = mode === "hybrid" ? hybridSearch(docs, query, settings.search.limit) : keywordSearch(docs, query, settings.search.limit);
  return { mode, results };
}

export async function listByTag(actor: Actor, tag: string) {
  const index = await vaultIndex(actor);
  const core = [];
  const release = await currentRelease();
  for (const note of index.core) {
    const { meta } = parseFrontmatter(release.files[note.path] || "");
    const tags = Array.isArray(meta.tags) ? meta.tags.map(String) : [];
    if (tags.includes(tag) || note.group === tag) core.push(note);
  }
  const personal = index.personal.filter((n) => n.tags.includes(tag));
  return { tag, core, personal };
}

export async function listByFolder(actor: Actor, folder: string) {
  const index = await vaultIndex(actor);
  if (folder === "Personal" || folder.startsWith("Personal")) {
    return { folder, core: [], personal: index.personal.filter((n) => n.folder === folder || folder === "Personal") };
  }
  return {
    folder,
    core: index.core.filter((n) => n.group === folder || n.path.startsWith(`Core/${folder}`)),
    personal: index.personal.filter((n) => n.folder === folder),
  };
}

export async function flaggedAnnotationsForRelease(version: string) {
  const release = await currentRelease();
  const target = version === release.version ? release : await (await import("./core")).loadRelease(version);
  const rows = await sql<{ id: string; user_id: string; target: string; base_hash: string }>(
    `SELECT id, user_id, target, base_hash FROM annotations`,
  );
  return rows
    .map((row) => {
      const hash = noteHash(target, row.target);
      const review = !hash ? "missing" : hash === row.base_hash ? "unchanged" : "changed";
      return { ...row, review };
    })
    .filter((r) => r.review !== "unchanged");
}
