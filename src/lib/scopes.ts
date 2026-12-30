export const LEGACY_SCOPES = ["read", "write", "write-staging", "admin"] as const;
export const DESKTOP_SCOPES = ["read:core", "read:overlay", "write:overlay", "run:flows"] as const;
export const TOKEN_SCOPES = [...LEGACY_SCOPES, ...DESKTOP_SCOPES] as const;
export type TokenScope = (typeof TOKEN_SCOPES)[number];

const IMPLIES: Record<string, string[]> = {
  admin: ["read", "write", "write-staging", "admin", "read:core", "read:overlay", "write:overlay", "run:flows"],
  read: ["read", "read:core", "read:overlay"],
  write: ["write", "write:overlay", "read", "read:core", "read:overlay", "run:flows"],
  "write-staging": ["write-staging"],
  "read:core": ["read:core"],
  "read:overlay": ["read:overlay"],
  "write:overlay": ["write:overlay", "read:overlay"],
  "run:flows": ["run:flows"],
};

export function expandScopes(scopes: string[]): string[] {
  const out = new Set<string>();
  for (const scope of scopes) {
    for (const implied of IMPLIES[scope] || [scope]) out.add(implied);
  }
  return [...out];
}

export function scopeSatisfied(have: string[], need: string): boolean {
  const expanded = new Set(expandScopes(have));
  if (expanded.has("admin") || expanded.has(need)) return true;
  if (need === "read" && (expanded.has("read:core") || expanded.has("read:overlay") || expanded.has("run:flows"))) return true;
  return false;
}
