import { sql, sqlOne } from "./db";
import { AppError } from "./errors";
import { newId } from "./ids";
import { writeAudit } from "./audit";
import { createAnnotation, createPersonalNote } from "./overlay";
import { parseJson, type Actor } from "./users";

export async function listStaging(userId: string, status?: string) {
  const rows = status
    ? await sql(`SELECT * FROM staging_items WHERE user_id = $1 AND status = $2 ORDER BY created_at DESC`, [userId, status])
    : await sql(`SELECT * FROM staging_items WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
  return rows.map((r) => ({ ...r, payload: parseJson(r.payload, {}) }));
}

export async function listAllStaging(status = "staged") {
  const rows = await sql(`SELECT * FROM staging_items WHERE status = $1 ORDER BY created_at DESC`, [status]);
  return rows.map((r) => ({ ...r, payload: parseJson(r.payload, {}) }));
}

export async function createStaging(
  actor: Actor,
  kind: "note" | "annotation" | "core_proposal",
  payload: Record<string, unknown>,
) {
  const id = newId();
  await sql(
    `INSERT INTO staging_items (id, user_id, kind, payload, status) VALUES ($1, $2, $3, $4::jsonb, 'staged')`,
    [id, actor.user.id, kind, JSON.stringify(payload)],
  );
  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: "staging.create",
    target: id,
    detail: { kind },
  });
  return getStaging(actor.user.id, id);
}

export async function getStaging(userId: string, id: string) {
  const row = await sqlOne<Record<string, unknown>>(`SELECT * FROM staging_items WHERE id = $1 AND user_id = $2`, [
    id,
    userId,
  ]);
  if (!row) throw new AppError(404, "not_found", "Staging item not found");
  return { ...row, payload: parseJson(row.payload, {}) };
}

export async function reviewStaging(
  actor: Actor,
  id: string,
  decision: "promote" | "reject" | "revise",
  reviewNote = "",
) {
  const row = await sqlOne<Record<string, unknown>>(`SELECT * FROM staging_items WHERE id = $1`, [id]);
  if (!row) throw new AppError(404, "not_found", "Staging item not found");
  if (row.user_id !== actor.user.id && actor.user.role !== "admin" && actor.user.role !== "reviewer") {
    throw new AppError(403, "forbidden", "You can only review your own staging items");
  }
  const payload = parseJson<Record<string, unknown>>(row.payload, {});
  if (decision === "promote") {
    const owner = { ...actor, user: { ...actor.user, id: String(row.user_id) } };
    if (row.kind === "note") {
      await createPersonalNote(owner, {
        title: payload.title,
        body: payload.body,
        folder: payload.folder || "Personal",
        tags: payload.tags,
        source: "promoted",
      });
    } else if (row.kind === "annotation") {
      await createAnnotation(owner, { target: payload.target, body: payload.body, source: "promoted" });
    }
    await sql(`UPDATE staging_items SET status = 'promoted', review_note = $2, updated_at = now() WHERE id = $1`, [
      id,
      reviewNote,
    ]);
  } else if (decision === "reject") {
    await sql(`UPDATE staging_items SET status = 'rejected', review_note = $2, updated_at = now() WHERE id = $1`, [
      id,
      reviewNote,
    ]);
  } else {
    await sql(`UPDATE staging_items SET status = 'revise', review_note = $2, updated_at = now() WHERE id = $1`, [
      id,
      reviewNote,
    ]);
  }
  await writeAudit({
    actorUserId: actor.user.id,
    actorKind: actor.kind,
    action: `staging.${decision}`,
    target: id,
    detail: { reviewNote },
  });
  return { id, status: decision === "promote" ? "promoted" : decision === "reject" ? "rejected" : "revise" };
}
