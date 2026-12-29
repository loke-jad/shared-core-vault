import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { sql, sqlOne } from "./db";
import { AppError } from "./errors";
import { newId, sha256 } from "./ids";
import { getServerSettings } from "./settings";

function isPrivateIp(ip: string): boolean {
  if (ip === "127.0.0.1" || ip === "::1" || ip === "0.0.0.0") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254.")) return true;
  const m = ip.match(/^172\.(\d+)\./);
  if (m && Number(m[1]) >= 16 && Number(m[1]) <= 31) return true;
  return false;
}

export async function assertSafeWebhookUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new AppError(400, "invalid_webhook", "Webhook URL is invalid");
  }
  if (url.protocol !== "https:") throw new AppError(400, "invalid_webhook", "Webhooks must use https");
  if (url.username || url.password) throw new AppError(400, "invalid_webhook", "Webhook URL cannot include credentials");
  const host = url.hostname;
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new AppError(400, "invalid_webhook", "Webhook host is not allowed");
  }
  const ips = isIP(host) ? [host] : (await lookup(host, { all: true })).map((r) => r.address);
  if (ips.some(isPrivateIp)) throw new AppError(400, "invalid_webhook", "Webhook host is not allowed");
  return url;
}

export async function listWebhooks(userId: string) {
  return sql(`SELECT id, url, events, created_at FROM webhooks WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
}

export async function createWebhook(userId: string, url: string, events: string[]) {
  const settings = await getServerSettings();
  if (!settings.features.webhooks) throw new AppError(403, "disabled", "Webhooks are disabled");
  await assertSafeWebhookUrl(url);
  const id = newId();
  const secret = `whsec_${newId()}`;
  await sql(`INSERT INTO webhooks (id, user_id, url, secret, events) VALUES ($1, $2, $3, $4, $5::jsonb)`, [
    id,
    userId,
    url,
    secret,
    JSON.stringify(events.length ? events : ["note.changed"]),
  ]);
  return { id, url, events, secret };
}

export async function deleteWebhook(userId: string, id: string) {
  const row = await sqlOne(`SELECT id FROM webhooks WHERE id = $1 AND user_id = $2`, [id, userId]);
  if (!row) throw new AppError(404, "not_found", "Webhook not found");
  await sql(`DELETE FROM webhooks WHERE id = $1 AND user_id = $2`, [id, userId]);
  return { deleted: id };
}

export async function dispatchWebhooks(userId: string, event: string, payload: unknown) {
  const settings = await getServerSettings();
  if (!settings.features.webhooks) return;
  const hooks = await sql<{ id: string; url: string; secret: string; events: unknown }>(
    `SELECT id, url, secret, events FROM webhooks WHERE user_id = $1`,
    [userId],
  );
  for (const hook of hooks) {
    const events = Array.isArray(hook.events) ? hook.events : [];
    if (events.length && !events.includes(event) && !events.includes("*")) continue;
    const body = JSON.stringify({ event, payload, sent_at: new Date().toISOString() });
    const signature = sha256(`${hook.secret}.${body}`);
    try {
      await assertSafeWebhookUrl(hook.url);
      await fetch(hook.url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-vault-signature": signature,
        },
        body,
        redirect: "manual",
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      // Delivery is best-effort; failures stay in server logs only as a generic miss.
    }
  }
}
