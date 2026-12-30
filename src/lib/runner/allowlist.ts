import { AppError } from "../errors";

export const OPENAI_RUNNER_BASE_URL = "https://api.openai.com/v1";

export type AllowedModelUrl = {
  url: string;
  sendKey: boolean;
};

export function parseModelUrl(value: unknown): URL {
  const raw = String(value || "").trim().replace(/\/$/, "");
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new AppError(400, "invalid_request", "Model address must be an absolute http or https URL");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new AppError(400, "invalid_request", "Model address must use http or https");
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new AppError(400, "invalid_request", "Model address must not include credentials, query, or hash");
  }
  return parsed;
}

export function originKey(url: URL): string {
  const port = url.port || (url.protocol === "https:" ? "443" : "80");
  return `${url.protocol}//${url.hostname.toLowerCase()}:${port}`;
}

export function normalizeModelUrl(value: unknown): string {
  const parsed = parseModelUrl(value);
  const path = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/$/, "");
  const port = parsed.port ? `:${parsed.port}` : "";
  return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${port}${path}`;
}

export function defaultAllowList(): AllowedModelUrl[] {
  return [{ url: OPENAI_RUNNER_BASE_URL, sendKey: true }];
}

export function cleanAllowList(input: unknown): AllowedModelUrl[] {
  const rows = Array.isArray(input) ? input : [];
  const out: AllowedModelUrl[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const url = normalizeModelUrl(typeof row === "string" ? row : (row as { url?: unknown })?.url);
    if (url === OPENAI_RUNNER_BASE_URL) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    const sendKey = typeof row === "object" && row && "sendKey" in row ? Boolean((row as { sendKey?: unknown }).sendKey) : false;
    out.push({ url, sendKey });
  }
  return out;
}

export function matchAllowedUrl(baseUrl: string, allowList: AllowedModelUrl[]): AllowedModelUrl {
  const wanted = normalizeModelUrl(baseUrl);
  const parsed = parseModelUrl(wanted);
  const defaults = defaultAllowList();
  const all = [...defaults, ...allowList];
  const match = all.find((entry) => {
    const allowed = parseModelUrl(entry.url);
    return originKey(allowed) === originKey(parsed) && normalizeModelUrl(entry.url) === wanted;
  });
  if (!match) {
    throw new AppError(400, "invalid_request", "That model address is not on the runner allow-list");
  }
  return match;
}

export function redirectAllowed(location: string, current: string, allowList: AllowedModelUrl[]): boolean {
  let next: URL;
  try {
    next = new URL(location, current);
  } catch {
    return false;
  }
  try {
    matchAllowedUrl(normalizeModelUrl(next.toString().replace(/\/chat\/completions$/, "")), allowList);
    return true;
  } catch {
    const all = [...defaultAllowList(), ...allowList];
    return all.some((entry) => originKey(parseModelUrl(entry.url)) === originKey(next));
  }
}
