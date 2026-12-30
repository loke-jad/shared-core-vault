import { getIdentity, type VerifiedIdentity } from "../../cursor/identity";
import { sql, sqlOne } from "./db";
import { AppError } from "./errors";
import { newId, sha256 } from "./ids";
import { getServerSettings } from "./settings";
import { ensureCoreSeeded } from "./core";
import { writeAudit } from "./audit";
import { scopeSatisfied } from "./scopes";

export type User = {
  id: string;
  identity_sub: string;
  email: string;
  name: string;
  role: "admin" | "user" | "reviewer";
  status: "active" | "suspended";
  quota_notes: number;
  created_at: string;
};

export type Actor = {
  user: User;
  kind: "person" | "token" | "key";
  scopes: string[];
  tokenId?: string;
  identity?: VerifiedIdentity;
};

const ALL_SCOPES = ["read", "write", "write-staging", "admin", "read:core", "read:overlay", "write:overlay", "run:flows"];

export function parseJson<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

export async function getUserById(id: string): Promise<User | null> {
  return sqlOne<User>(`SELECT * FROM users WHERE id = $1`, [id]);
}

export async function listUsers(): Promise<User[]> {
  return sql<User>(`SELECT * FROM users ORDER BY created_at ASC`);
}

async function upsertFromIdentity(identity: VerifiedIdentity): Promise<User> {
  await ensureCoreSeeded();
  const existing = await sqlOne<User>(`SELECT * FROM users WHERE identity_sub = $1`, [identity.sub]);
  if (existing) {
    if (existing.email !== identity.email || existing.name !== (identity.name || existing.name)) {
      await sql(`UPDATE users SET email = $2, name = $3 WHERE id = $1`, [
        existing.id,
        identity.email,
        identity.name || existing.name,
      ]);
      return { ...existing, email: identity.email, name: identity.name || existing.name };
    }
    return existing;
  }

  const settings = await getServerSettings();
  const count = await sqlOne<{ n: string | number }>(`SELECT COUNT(*)::int AS n FROM users`);
  const n = Number(count?.n ?? 0);
  if (n > 0 && settings.registration.mode === "closed") {
    throw new AppError(403, "registration_closed", "This vault is not accepting new readers");
  }
  const adminCount = await sqlOne<{ n: string | number }>(`SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin'`);
  const hasAdmin = Number(adminCount?.n ?? 0) > 0;
  const person = identity.kind === "person";
  const teamAdmin = identity.appVisibility === "team" && person && identity.teamRole === "admin";
  const role = person && (!hasAdmin || teamAdmin) ? "admin" : "user";
  const user: User = {
    id: newId(),
    identity_sub: identity.sub,
    email: identity.email,
    name: identity.name || identity.email || "Reader",
    role,
    status: "active",
    quota_notes: settings.quotas.notes,
    created_at: new Date().toISOString(),
  };
  await sql(
    `INSERT INTO users (id, identity_sub, email, name, role, status, quota_notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [user.id, user.identity_sub, user.email, user.name, user.role, user.status, user.quota_notes],
  );
  return user;
}

export async function createTestUser( partial: Partial<User> & { identity_sub: string }): Promise<User> {
  await ensureCoreSeeded();
  const settings = await getServerSettings();
  const user: User = {
    id: partial.id || newId(),
    identity_sub: partial.identity_sub,
    email: partial.email || "",
    name: partial.name || partial.identity_sub,
    role: partial.role || "user",
    status: partial.status || "active",
    quota_notes: partial.quota_notes || settings.quotas.notes,
    created_at: new Date().toISOString(),
  };
  await sql(
    `INSERT INTO users (id, identity_sub, email, name, role, status, quota_notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [user.id, user.identity_sub, user.email, user.name, user.role, user.status, user.quota_notes],
  );
  return user;
}

export async function updateUser(id: string, patch: Partial<Pick<User, "role" | "status" | "quota_notes" | "name">>) {
  const user = await getUserById(id);
  if (!user) throw new AppError(404, "not_found", "User not found");
  const next = { ...user, ...patch };
  await sql(`UPDATE users SET role = $2, status = $3, quota_notes = $4, name = $5 WHERE id = $1`, [
    id,
    next.role,
    next.status,
    next.quota_notes,
    next.name,
  ]);
  return next;
}

export async function resolveActor(request: Request): Promise<Actor> {
  await ensureCoreSeeded();
  const header = request.headers.get("authorization") || "";
  if (header.startsWith("Bearer ")) {
    const token = header.slice(7).trim();
    const row = await sqlOne<{
      id: string;
      user_id: string;
      scopes: unknown;
      revoked_at: string | null;
      expires_at: string | null;
    }>(`SELECT id, user_id, scopes, revoked_at, expires_at FROM api_tokens WHERE token_hash = $1`, [sha256(token)]);
    if (!row || row.revoked_at) throw new AppError(401, "invalid_token", "Invalid or revoked token");
    if (row.expires_at && Date.parse(row.expires_at) <= Date.now()) {
      throw new AppError(401, "token_expired", "This token has expired");
    }
    const user = await getUserById(row.user_id);
    if (!user) throw new AppError(401, "invalid_token", "Invalid or revoked token");
    if (user.status !== "active") throw new AppError(403, "suspended", "This account is suspended");
    await sql(`UPDATE api_tokens SET last_used_at = now() WHERE id = $1`, [row.id]);
    await writeAudit({
      actorUserId: user.id,
      actorKind: "token",
      action: "token.use",
      target: row.id,
      detail: { path: new URL(request.url).pathname },
    });
    return { user, kind: "token", scopes: parseJson<string[]>(row.scopes, ["read"]), tokenId: row.id };
  }

  const identity = await getIdentity(request);
  if (!identity.verified) throw new AppError(401, "unauthorized", "Sign in required");
  if (process.env.CURSOR_APP_ID && identity.simulated) {
    throw new AppError(401, "unauthorized", "Sign in required");
  }
  const user = await upsertFromIdentity(identity);
  if (user.status !== "active") throw new AppError(403, "suspended", "This account is suspended");
  const scopes = user.role === "admin" ? ALL_SCOPES : ["read", "write", "write-staging", "read:core", "read:overlay", "write:overlay", "run:flows"];
  return { user, kind: identity.kind === "key" ? "key" : "person", scopes, identity };
}

export function requireScope(actor: Actor, scope: string) {
  if (actor.user.role === "admin" && actor.kind !== "token") return;
  if (scopeSatisfied(actor.scopes, scope)) return;
  if (scope === "read" && actor.scopes.length > 0) return;
  throw new AppError(403, "insufficient_scope", `This token needs the ${scope} scope`);
}

export function requireAdmin(actor: Actor) {
  if (actor.user.role !== "admin") throw new AppError(403, "forbidden", "Admin access required");
  if (actor.kind === "token" && !actor.scopes.includes("admin")) {
    throw new AppError(403, "insufficient_scope", "This token needs the admin scope");
  }
}

export function requireReviewer(actor: Actor) {
  if (actor.user.role === "admin" || actor.user.role === "reviewer") {
    if (actor.kind === "token" && !actor.scopes.includes("admin")) {
      throw new AppError(403, "insufficient_scope", "Review requires an admin-scoped token");
    }
    return;
  }
  throw new AppError(403, "forbidden", "Reviewer access required");
}
