import { getServerSettings, updateServerSettings } from "../settings";
import { RISKY_TOOLS, SAFE_TOOLS, type Budget } from "./types";

export type RunnerSettings = {
  provider: "mock" | "openai";
  baseUrl: string;
  model: string;
  budgets: Budget;
  allowedTools: string[];
};

export const RUNNER_FALLBACK: RunnerSettings = {
  provider: "mock",
  baseUrl: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  budgets: { maxSteps: 800, maxTokens: 120000, maxMs: 30 * 60 * 1000 },
  allowedTools: [...SAFE_TOOLS],
};

export async function getRunnerSettings(): Promise<RunnerSettings> {
  const settings = await getServerSettings();
  const stored = settings.runner || RUNNER_FALLBACK;
  const allowed = Array.isArray(stored.allowedTools) ? stored.allowedTools.map(String) : RUNNER_FALLBACK.allowedTools;
  return {
    provider: stored.provider === "openai" ? "openai" : "mock",
    baseUrl: String(stored.baseUrl || RUNNER_FALLBACK.baseUrl).replace(/\/$/, ""),
    model: String(stored.model || RUNNER_FALLBACK.model),
    budgets: {
      maxSteps: clamp(stored.budgets?.maxSteps, 1, 2000, RUNNER_FALLBACK.budgets.maxSteps),
      maxTokens: clamp(stored.budgets?.maxTokens, 100, 400000, RUNNER_FALLBACK.budgets.maxTokens),
      maxMs: clamp(stored.budgets?.maxMs, 1000, 30 * 60 * 1000, RUNNER_FALLBACK.budgets.maxMs),
    },
    allowedTools: allowed.filter((tool) => (SAFE_TOOLS as readonly string[]).includes(tool) || (RISKY_TOOLS as readonly string[]).includes(tool)),
  };
}

export async function saveRunnerSettings(patch: Partial<RunnerSettings>): Promise<RunnerSettings & { keyConfigured: boolean }> {
  const current = await getRunnerSettings();
  const next: RunnerSettings = {
    provider: patch.provider === "openai" ? "openai" : patch.provider === "mock" ? "mock" : current.provider,
    baseUrl: patch.baseUrl ? String(patch.baseUrl).replace(/\/$/, "") : current.baseUrl,
    model: patch.model ? String(patch.model).slice(0, 120) : current.model,
    budgets: {
      maxSteps: clamp(patch.budgets?.maxSteps, 1, 2000, current.budgets.maxSteps),
      maxTokens: clamp(patch.budgets?.maxTokens, 100, 400000, current.budgets.maxTokens),
      maxMs: clamp(patch.budgets?.maxMs, 1000, 30 * 60 * 1000, current.budgets.maxMs),
    },
    allowedTools: Array.isArray(patch.allowedTools) ? patch.allowedTools.map(String) : current.allowedTools,
  };
  await updateServerSettings({ runner: next } as never);
  return { ...next, keyConfigured: Boolean(process.env.RUNNER_API_KEY?.trim()) };
}

function clamp(value: unknown, min: number, max: number, fallback: number) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function resolveBudget(defaults: Budget, input?: Record<string, unknown> | null): Budget {
  const src = input || {};
  const pick = (camel: keyof Budget, snake: string) => (src[camel] ?? src[snake]);
  const given = (value: unknown) => value !== undefined && value !== null && value !== "";
  return {
    maxSteps: given(pick("maxSteps", "max_steps")) ? clamp(pick("maxSteps", "max_steps"), 1, 2000, defaults.maxSteps) : defaults.maxSteps,
    maxTokens: given(pick("maxTokens", "max_tokens")) ? clamp(pick("maxTokens", "max_tokens"), 100, 400000, defaults.maxTokens) : defaults.maxTokens,
    maxMs: given(pick("maxMs", "max_ms")) ? clamp(pick("maxMs", "max_ms"), 1000, 30 * 60 * 1000, defaults.maxMs) : defaults.maxMs,
  };
}
