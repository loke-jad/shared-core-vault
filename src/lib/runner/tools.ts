import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { AppError } from "../errors";
import { consultManual } from "../manuals";
import { readCoreNote, readPersonalRendered, searchVault } from "../overlay";
import { createStaging } from "../staging";
import type { Actor } from "../users";
import { RISKY_TOOLS, SAFE_TOOLS, type ToolName } from "./types";

export function isRisky(name: string): boolean {
  return (RISKY_TOOLS as readonly string[]).includes(name);
}

export function isKnownTool(name: string): name is ToolName {
  return (SAFE_TOOLS as readonly string[]).includes(name) || (RISKY_TOOLS as readonly string[]).includes(name);
}

export async function runTool(actor: Actor, name: string, args: Record<string, unknown>): Promise<unknown> {
  if (!isKnownTool(name)) throw new AppError(400, "unknown_tool", `Unknown tool ${name}`);
  switch (name) {
    case "vault_search":
      return searchVault(actor, String(args.query || ""));
    case "vault_read": {
      const id = String(args.id || "");
      try {
        return await readCoreNote(actor, id);
      } catch (error) {
        if (error instanceof AppError && error.status === 404) return readPersonalRendered(actor, id);
        throw error;
      }
    }
    case "consult_manual":
      return consultManual(String(args.domain_key || ""), String(args.query || ""));
    case "write_staging_note":
      return createStaging(actor, "note", {
        title: String(args.title || "Runner note"),
        body: String(args.body || ""),
        folder: "Personal",
        tags: ["runner"],
      });
    case "ask_human":
      return { asked: String(args.question || "") };
    case "fetch_link":
      return fetchPublic(String(args.url || ""));
    case "http_request":
      return fetchPublic(String(args.url || ""));
    case "shell":
      return { executed: false, reason: "Shell stays disabled on this server even after approval.", command: String(args.command || "") };
    case "mcp_call":
      return { executed: false, reason: "External MCP clients are not enabled on this server." };
    default:
      throw new AppError(400, "unknown_tool", `Unknown tool ${name}`);
  }
}

async function fetchPublic(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new AppError(400, "invalid_request", "URL is invalid");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new AppError(400, "invalid_request", "Only http and https links can be read");
  await assertPublicHost(url.hostname);
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) });
  const text = await response.text();
  return { url: url.toString(), status: response.status, body: text.slice(0, 4000) };
}

async function assertPublicHost(hostname: string) {
  const host = hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    throw new AppError(400, "blocked_host", "That host is not allowed");
  }
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map((item) => item.address);
  for (const address of addresses) {
    if (isPrivate(address)) throw new AppError(400, "blocked_host", "That host is not allowed");
  }
}

function isPrivate(address: string) {
  if (address === "::1" || address.startsWith("fe80:") || address.startsWith("fc") || address.startsWith("fd")) return true;
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts;
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}
