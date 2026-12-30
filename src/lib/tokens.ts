import { sql, sqlOne } from "./db";
import { AppError } from "./errors";
import { newId, newToken } from "./ids";
import { parseJson, type User } from "./users";
import { getServerSettings } from "./settings";
import { writeAudit } from "./audit";
import { TOKEN_SCOPES, type TokenScope } from "./scopes";

export { TOKEN_SCOPES, type TokenScope };

export async function listTokens(userId: string) {
  const rows = await sql<{
    id: string;
    name: string;
    prefix: string;
    scopes: unknown;
    created_at: string;
    last_used_at: string | null;
    revoked_at: string | null;
    expires_at: string | null;
  }>(
    `SELECT id, name, prefix, scopes, created_at, last_used_at, revoked_at, expires_at
     FROM api_tokens WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId],
  );
  return rows.map((r) => ({ ...r, scopes: parseJson<string[]>(r.scopes, []) }));
}

export async function createToken(user: User, name: string, scopes: string[], actorKind: string, expiresAt?: string | null) {
  const settings = await getServerSettings();
  const existing = await sqlOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM api_tokens WHERE user_id = $1 AND revoked_at IS NULL`,
    [user.id],
  );
  if (Number(existing?.n ?? 0) >= settings.quotas.tokens) {
    throw new AppError(429, "quota_exceeded", "Token quota reached");
  }
  const clean = [...new Set(scopes)].filter((s): s is TokenScope => TOKEN_SCOPES.includes(s as TokenScope));
  if (clean.length === 0) clean.push("read");
  if (clean.includes("admin") && user.role !== "admin") {
    throw new AppError(403, "forbidden", "Only admins can mint admin tokens");
  }
  if (!clean.some((scope) => scope === "read" || scope === "read:core" || scope === "read:overlay" || scope === "admin")) {
    clean.unshift("read");
  }
  let expiry: string | null = null;
  if (expiresAt) {
    const parsed = Date.parse(expiresAt);
    if (!Number.isFinite(parsed) || parsed <= Date.now()) {
      throw new AppError(400, "invalid_request", "Token expiry must be a future timestamp");
    }
    expiry = new Date(parsed).toISOString();
  }
  const { token, hash, prefix } = newToken();
  const id = newId();
  await sql(
    `INSERT INTO api_tokens (id, user_id, name, token_hash, prefix, scopes, expires_at) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
    [id, user.id, name.slice(0, 80) || "API token", hash, prefix, JSON.stringify(clean), expiry],
  );
  await writeAudit({
    actorUserId: user.id,
    actorKind,
    action: "token.create",
    target: id,
    detail: { name, scopes: clean, prefix, expires_at: expiry },
  });
  return { id, name, prefix, scopes: clean, expires_at: expiry, token };
}

export async function revokeToken(userId: string, tokenId: string, actorKind: string) {
  const row = await sqlOne(`SELECT id FROM api_tokens WHERE id = $1 AND user_id = $2`, [tokenId, userId]);
  if (!row) throw new AppError(404, "not_found", "Token not found");
  await sql(`UPDATE api_tokens SET revoked_at = now() WHERE id = $1 AND user_id = $2`, [tokenId, userId]);
  await writeAudit({ actorUserId: userId, actorKind, action: "token.revoke", target: tokenId });
  return { revoked: tokenId };
}

export async function issueTokenForTests(user: User, scopes: string[]) {
  return createToken(user, "test", scopes, "test");
}
