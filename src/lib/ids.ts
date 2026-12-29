import { createHash, randomBytes, randomUUID } from "node:crypto";

export function newId(): string {
  return randomUUID().replaceAll("-", "");
}

export function sha256(data: string | Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

export function newToken(): { token: string; hash: string; prefix: string } {
  const token = `scv_${randomBytes(32).toString("base64url")}`;
  return { token, hash: sha256(token), prefix: token.slice(0, 12) };
}

export function nowIso(): string {
  return new Date().toISOString();
}
