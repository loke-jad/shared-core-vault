import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { sql, sqlOne } from "./db";
import { AppError } from "./errors";
import { parseFrontmatter } from "./frontmatter";
import { sha256 } from "./ids";

export type CoreNoteMeta = {
  id: string;
  title: string;
  group: string;
  path: string;
  flow: string;
  related: string[];
};

export type Manifest = {
  version: string;
  notes: Record<string, CoreNoteMeta>;
  files: Record<string, string>;
};

export type LoadedRelease = {
  version: string;
  manifest: Manifest;
  files: Record<string, string>;
};

const cache = globalThis as unknown as { coreRelease?: LoadedRelease };

function releasesRoot(): string {
  return path.resolve(process.cwd(), "releases");
}

export async function listDiskReleases(): Promise<string[]> {
  const entries = await readdir(releasesRoot(), { withFileTypes: true }).catch(() => []);
  return entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
}

export async function readDiskRelease(version: string): Promise<LoadedRelease> {
  if (!/^[A-Za-z0-9_-]+$/.test(version)) throw new AppError(400, "invalid_version", "Invalid release version");
  const root = path.join(releasesRoot(), version);
  const manifest = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8")) as Manifest;
  const files: Record<string, string> = {};
  for (const [name, expected] of Object.entries(manifest.files)) {
    const resolved = path.resolve(root, name);
    if (!resolved.startsWith(root + path.sep) && resolved !== root) {
      throw new AppError(500, "invalid_release", "Invalid release path");
    }
    const data = await readFile(resolved);
    const hash = sha256(data);
    if (hash !== expected) throw new AppError(500, "core_tampered", `Core release changed: ${name}`);
    files[name] = data.toString("utf8");
  }
  return { version: manifest.version || version, manifest, files };
}

export async function importRelease(release: LoadedRelease): Promise<void> {
  await sql(
    `INSERT INTO core_releases (version, manifest) VALUES ($1, $2::jsonb)
     ON CONFLICT (version) DO UPDATE SET manifest = EXCLUDED.manifest, imported_at = now()`,
    [release.version, JSON.stringify(release.manifest)],
  );
  await sql(`DELETE FROM core_files WHERE version = $1`, [release.version]);
  for (const [filePath, content] of Object.entries(release.files)) {
    await sql(
      `INSERT INTO core_files (version, path, content, sha256) VALUES ($1, $2, $3, $4)`,
      [release.version, filePath, content, release.manifest.files[filePath] || sha256(content)],
    );
  }
  for (const [id, note] of Object.entries(release.manifest.notes)) {
    const { meta } = parseFrontmatter(release.files[note.path] || "");
    const status = typeof meta.status === "string" ? meta.status : "staged";
    await sql(
      `INSERT INTO core_note_status (note_id, status) VALUES ($1, $2)
       ON CONFLICT (note_id) DO NOTHING`,
      [id, status],
    );
  }
}

export async function ensureCoreSeeded(): Promise<LoadedRelease> {
  if (cache.coreRelease) return cache.coreRelease;
  const versions = await listDiskReleases();
  for (const version of versions) {
    const existing = await sqlOne(`SELECT version FROM core_releases WHERE version = $1`, [version]);
    if (!existing) await importRelease(await readDiskRelease(version));
  }
  const state = await sqlOne<{ current_version: string }>(`SELECT current_version FROM core_state WHERE id = 1`);
  const current = state?.current_version || versions[versions.length - 1] || "v1";
  if (!state) {
    await sql(`INSERT INTO core_state (id, current_version) VALUES (1, $1) ON CONFLICT (id) DO NOTHING`, [current]);
  }
  cache.coreRelease = await loadRelease(current);
  return cache.coreRelease;
}

export async function loadRelease(version: string): Promise<LoadedRelease> {
  const row = await sqlOne<{ manifest: Manifest }>(`SELECT manifest FROM core_releases WHERE version = $1`, [version]);
  if (!row) throw new AppError(404, "release_not_found", `Release ${version} is not imported`);
  const filesRows = await sql<{ path: string; content: string; sha256: string }>(
    `SELECT path, content, sha256 FROM core_files WHERE version = $1`,
    [version],
  );
  const files: Record<string, string> = {};
  for (const file of filesRows) {
    if (sha256(file.content) !== file.sha256) {
      throw new AppError(500, "core_tampered", `Stored core file changed: ${file.path}`);
    }
    files[file.path] = file.content;
  }
  const manifest = typeof row.manifest === "string" ? JSON.parse(row.manifest) : row.manifest;
  return { version, manifest, files };
}

export async function currentRelease(): Promise<LoadedRelease> {
  await ensureCoreSeeded();
  const state = await sqlOne<{ current_version: string }>(`SELECT current_version FROM core_state WHERE id = 1`);
  const version = state?.current_version || "v1";
  if (cache.coreRelease?.version === version) return cache.coreRelease;
  cache.coreRelease = await loadRelease(version);
  return cache.coreRelease;
}

export function invalidateCoreCache(): void {
  cache.coreRelease = undefined;
}

export async function publishRelease(version: string): Promise<LoadedRelease> {
  const imported = await sqlOne(`SELECT version FROM core_releases WHERE version = $1`, [version]);
  if (!imported) {
    const disk = await listDiskReleases();
    if (!disk.includes(version)) throw new AppError(404, "release_not_found", `Release ${version} not found`);
    await importRelease(await readDiskRelease(version));
  }
  await sql(`INSERT INTO core_state (id, current_version) VALUES (1, $1)
             ON CONFLICT (id) DO UPDATE SET current_version = EXCLUDED.current_version`, [version]);
  invalidateCoreCache();
  return currentRelease();
}

export async function noteStatuses(): Promise<Record<string, { status: string; reviewed_by: string }>> {
  const rows = await sql<{ note_id: string; status: string; reviewed_by: string }>(
    `SELECT note_id, status, reviewed_by FROM core_note_status`,
  );
  return Object.fromEntries(rows.map((r) => [r.note_id, { status: r.status, reviewed_by: r.reviewed_by }]));
}

export async function setNoteStatus(noteId: string, status: string, reviewedBy: string): Promise<void> {
  await sql(
    `INSERT INTO core_note_status (note_id, status, reviewed_by, reviewed_at)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (note_id) DO UPDATE SET status = EXCLUDED.status, reviewed_by = EXCLUDED.reviewed_by, reviewed_at = now()`,
    [noteId, status, reviewedBy],
  );
}

export function noteHash(release: LoadedRelease, noteId: string): string | null {
  const note = release.manifest.notes[noteId];
  if (!note) return null;
  return release.manifest.files[note.path] || sha256(release.files[note.path] || "");
}

export type DiffEntry = { path: string; change: "added" | "removed" | "changed" | "unchanged" };

export function diffReleases(a: LoadedRelease, b: LoadedRelease): DiffEntry[] {
  const paths = new Set([...Object.keys(a.files), ...Object.keys(b.files)]);
  return [...paths].sort().map((p) => {
    if (!(p in a.files)) return { path: p, change: "added" as const };
    if (!(p in b.files)) return { path: p, change: "removed" as const };
    if (a.files[p] !== b.files[p]) return { path: p, change: "changed" as const };
    return { path: p, change: "unchanged" as const };
  });
}
