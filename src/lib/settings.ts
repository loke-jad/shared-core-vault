import { sql, sqlOne } from "./db";

export type InstanceSettings = { name: string; tagline: string };
export type RegistrationSettings = { mode: "open" | "invite" | "closed" };
export type DefaultPrefs = {
  theme: "system" | "light" | "dark";
  defaultView: "home" | "search" | "personal";
  digest: "off" | "daily" | "weekly";
  hiddenCollections: string[];
};
export type QuotaSettings = { notes: number; tokens: number; bodyChars: number };
export type FeatureFlags = {
  webhooks: boolean;
  semanticSearch: boolean;
  mcp: boolean;
  agentStaging: boolean;
};
export type SearchSettings = { mode: "keyword" | "hybrid"; limit: number };
export type RunnerServerSettings = {
  provider: "mock" | "openai";
  baseUrl: string;
  model: string;
  budgets: { maxSteps: number; maxTokens: number; maxMs: number };
  allowedTools: string[];
  allowedBaseUrls?: { url: string; sendKey: boolean }[];
};

export type ServerSettings = {
  instance: InstanceSettings;
  registration: RegistrationSettings;
  defaults: DefaultPrefs;
  quotas: QuotaSettings;
  features: FeatureFlags;
  search: SearchSettings;
  runner: RunnerServerSettings;
};

const FALLBACK: ServerSettings = {
  instance: { name: "Shared Core Vault", tagline: "One shared core. A private overlay for every reader." },
  registration: { mode: "open" },
  defaults: { theme: "system", defaultView: "home", digest: "off", hiddenCollections: [] },
  quotas: { notes: 500, tokens: 20, bodyChars: 50000 },
  features: { webhooks: true, semanticSearch: true, mcp: true, agentStaging: true },
  search: { mode: "hybrid", limit: 30 },
  runner: {
    provider: "mock",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    budgets: { maxSteps: 800, maxTokens: 120000, maxMs: 180000 },
    allowedTools: ["vault_search", "vault_read", "consult_manual", "write_staging_note", "ask_human"],
  },
};

function parseValue<T>(value: unknown, fallback: T): T {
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

export async function getServerSettings(): Promise<ServerSettings> {
  const rows = await sql<{ key: string; value: unknown }>(`SELECT key, value FROM server_settings`);
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    instance: parseValue(map.instance, FALLBACK.instance),
    registration: parseValue(map.registration, FALLBACK.registration),
    defaults: parseValue(map.defaults, FALLBACK.defaults),
    quotas: parseValue(map.quotas, FALLBACK.quotas),
    features: parseValue(map.features, FALLBACK.features),
    search: parseValue(map.search, FALLBACK.search),
    runner: parseValue(map.runner, FALLBACK.runner),
  };
}

export async function updateServerSettings(patch: Partial<ServerSettings>): Promise<ServerSettings> {
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    await sql(
      `INSERT INTO server_settings (key, value) VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [key, JSON.stringify(value)],
    );
  }
  return getServerSettings();
}

export async function getUserPrefs(userId: string): Promise<DefaultPrefs & Record<string, unknown>> {
  const settings = await getServerSettings();
  const row = await sqlOne<{ prefs: unknown }>(`SELECT prefs FROM user_prefs WHERE user_id = $1`, [userId]);
  const stored = parseValue<Record<string, unknown>>(row?.prefs, {});
  return { ...settings.defaults, ...stored };
}

export async function saveUserPrefs(userId: string, prefs: Record<string, unknown>): Promise<Record<string, unknown>> {
  const current = await getUserPrefs(userId);
  const next = { ...current, ...prefs };
  await sql(
    `INSERT INTO user_prefs (user_id, prefs) VALUES ($1, $2::jsonb)
     ON CONFLICT (user_id) DO UPDATE SET prefs = EXCLUDED.prefs`,
    [userId, JSON.stringify(next)],
  );
  return next;
}
