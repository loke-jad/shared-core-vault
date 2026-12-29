import { sql, sqlOne } from "./db";
import { currentRelease, listDiskReleases } from "./core";
import { getServerSettings } from "./settings";

export async function healthStatus() {
  const started = Date.now();
  let db = "ok";
  try {
    await sql(`SELECT 1 AS ok`);
  } catch {
    db = "error";
  }
  let core = "ok";
  let version = "";
  let notes = 0;
  try {
    const release = await currentRelease();
    version = release.version;
    notes = Object.keys(release.manifest.notes).length;
  } catch {
    core = "error";
  }
  const users = await sqlOne<{ n: number }>(`SELECT COUNT(*)::int AS n FROM users`).catch(() => ({ n: 0 }));
  const settings = await getServerSettings().catch(() => null);
  return {
    ok: db === "ok" && core === "ok",
    db,
    core,
    version,
    notes,
    users: Number(users?.n ?? 0),
    disk_releases: await listDiskReleases(),
    features: settings?.features ?? null,
    latency_ms: Date.now() - started,
    time: new Date().toISOString(),
  };
}
