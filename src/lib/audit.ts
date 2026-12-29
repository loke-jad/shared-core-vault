import { sql } from "./db";
import { newId } from "./ids";

export async function writeAudit(entry: {
  actorUserId?: string | null;
  actorKind: string;
  action: string;
  target?: string | null;
  detail?: unknown;
  revertPayload?: unknown;
}): Promise<string> {
  const id = newId();
  await sql(
    `INSERT INTO audit_log (id, actor_user_id, actor_kind, action, target, detail, revert_payload)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb)`,
    [
      id,
      entry.actorUserId ?? null,
      entry.actorKind,
      entry.action,
      entry.target ?? null,
      JSON.stringify(entry.detail ?? {}),
      entry.revertPayload == null ? null : JSON.stringify(entry.revertPayload),
    ],
  );
  return id;
}

export async function listAudit(limit = 50, cursor?: string) {
  const take = Math.min(Math.max(limit, 1), 100);
  if (cursor) {
    return sql(
      `SELECT * FROM audit_log WHERE created_at < (SELECT created_at FROM audit_log WHERE id = $1)
       ORDER BY created_at DESC, id DESC LIMIT $2`,
      [cursor, take],
    );
  }
  return sql(`SELECT * FROM audit_log ORDER BY created_at DESC, id DESC LIMIT $1`, [take]);
}

export async function getAudit(id: string) {
  const rows = await sql(`SELECT * FROM audit_log WHERE id = $1`, [id]);
  return rows[0] ?? null;
}
