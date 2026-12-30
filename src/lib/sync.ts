import JSZip from "jszip";
import { createHash } from "node:crypto";
import { listDiskReleases, loadRelease, readDiskRelease, type LoadedRelease } from "./core";
import { sql, sqlOne } from "./db";
import { AppError } from "./errors";
import { newId } from "./ids";
import { listAnnotations, listPersonal, type Annotation, type PersonalNote } from "./overlay";
import type { Actor } from "./users";
import { writeAudit } from "./audit";

export async function listReleases() {
  const disk = await listDiskReleases();
  const imported = await sql<{ version: string; imported_at: string }>(`SELECT version, imported_at FROM core_releases ORDER BY version`);
  return {
    items: disk.map((version) => ({
      version,
      imported: imported.some((row) => row.version === version),
      imported_at: imported.find((row) => row.version === version)?.imported_at || null,
    })),
  };
}

async function releaseOrThrow(version: string): Promise<LoadedRelease> {
  try {
    return await loadRelease(version);
  } catch {
    return readDiskRelease(version);
  }
}

export async function releaseManifest(version: string) {
  const release = await releaseOrThrow(version);
  const notes = Object.entries(release.manifest.notes).map(([id, note]) => ({
    id,
    title: note.title,
    path: note.path,
    flow: note.flow,
    hash: release.manifest.files[note.path] || null,
    flow_hash: note.flow ? release.manifest.files[note.flow] || null : null,
    version: release.version,
  }));
  const etag = `"${createHash("sha256").update(JSON.stringify(release.manifest.files)).digest("hex")}"`;
  return {
    version: release.version,
    etag,
    notes,
    files: Object.entries(release.manifest.files).map(([path, hash]) => ({ path, hash })),
  };
}

export async function releaseArchive(version: string): Promise<{ zip: Buffer; etag: string }> {
  const release = await releaseOrThrow(version);
  const zip = new JSZip();
  for (const [name, content] of Object.entries(release.files)) {
    zip.file(name, content);
  }
  zip.file("manifest.json", JSON.stringify(release.manifest, null, 2));
  const body = Buffer.from(await zip.generateAsync({ type: "uint8array" }));
  const etag = `"${createHash("sha256").update(body).digest("hex")}"`;
  return { zip: body, etag };
}

export async function overlaySnapshot(userId: string) {
  const notes = await listPersonal(userId);
  const annotations = await listAnnotations(userId);
  return {
    notes,
    annotations,
    vector: {
      notes: Object.fromEntries(notes.map((note) => [note.id, Number(note.version || 1)])),
      annotations: Object.fromEntries(annotations.map((ann) => [ann.id, Number(ann.version || 1)])),
    },
  };
}

type IncomingNote = {
  id?: string;
  title?: string;
  body?: string;
  folder?: string;
  tags?: string[];
  base_version?: number;
};

type IncomingAnnotation = {
  id?: string;
  target?: string;
  body?: string;
  base_version?: number;
};

export async function syncOverlay(actor: Actor, body: Record<string, unknown>) {
  const incomingNotes = Array.isArray(body.notes) ? (body.notes as IncomingNote[]) : [];
  const incomingAnns = Array.isArray(body.annotations) ? (body.annotations as IncomingAnnotation[]) : [];
  const conflicts: unknown[] = [];
  const applied: { notes: string[]; annotations: string[] } = { notes: [], annotations: [] };

  for (const item of incomingNotes) {
    const title = String(item.title || "").trim();
    const text = String(item.body || "").trim();
    if (!title || !text) throw new AppError(400, "invalid_request", "Synced notes need a title and body");
    if (item.id) {
      const current = await sqlOne<PersonalNote>(`SELECT * FROM personal_notes WHERE id = $1 AND user_id = $2`, [item.id, actor.user.id]);
      if (!current) {
        await sql(
          `INSERT INTO personal_notes (id, user_id, title, body, folder, tags, status, source, version)
           VALUES ($1,$2,$3,$4,$5,$6::jsonb,'published','sync',1)`,
          [item.id, actor.user.id, title, text, item.folder || "Personal", JSON.stringify(item.tags || [])],
        );
        applied.notes.push(item.id);
        continue;
      }
      const serverVersion = Number(current.version || 1);
      const base = Number(item.base_version ?? 0);
      if (base !== serverVersion) {
        conflicts.push({ kind: "note", id: item.id, server: current, client: item });
        continue;
      }
      await sql(
        `UPDATE personal_notes SET title = $3, body = $4, folder = $5, tags = $6::jsonb, version = version + 1, updated_at = now()
         WHERE id = $1 AND user_id = $2`,
        [item.id, actor.user.id, title, text, item.folder || current.folder, JSON.stringify(item.tags || current.tags)],
      );
      applied.notes.push(item.id);
    } else {
      const id = newId();
      await sql(
        `INSERT INTO personal_notes (id, user_id, title, body, folder, tags, status, source, version)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,'published','sync',1)`,
        [id, actor.user.id, title, text, item.folder || "Personal", JSON.stringify(item.tags || [])],
      );
      applied.notes.push(id);
    }
  }

  for (const item of incomingAnns) {
    const text = String(item.body || "").trim();
    const target = String(item.target || "").trim();
    if (!text || !target) throw new AppError(400, "invalid_request", "Synced annotations need a target and body");
    if (item.id) {
      const current = await sqlOne<Annotation>(`SELECT * FROM annotations WHERE id = $1 AND user_id = $2`, [item.id, actor.user.id]);
      if (!current) {
        conflicts.push({ kind: "annotation", id: item.id, reason: "missing_on_server", client: item });
        continue;
      }
      const serverVersion = Number(current.version || 1);
      const base = Number(item.base_version ?? 0);
      if (base !== serverVersion) {
        conflicts.push({ kind: "annotation", id: item.id, server: current, client: item });
        continue;
      }
      await sql(`UPDATE annotations SET body = $3, version = version + 1, updated_at = now() WHERE id = $1 AND user_id = $2`, [
        item.id,
        actor.user.id,
        text,
      ]);
      applied.annotations.push(item.id);
    } else {
      const id = newId();
      await sql(
        `INSERT INTO annotations (id, user_id, target, body, base_hash, base_version, status, source, version)
         VALUES ($1,$2,$3,$4,'','', 'published','sync',1)`,
        [id, actor.user.id, target, text],
      );
      applied.annotations.push(id);
    }
  }

  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: "overlay.sync",
    detail: { applied, conflicts: conflicts.length },
  });
  const snapshot = await overlaySnapshot(actor.user.id);
  return { ...snapshot, applied, conflicts };
}
