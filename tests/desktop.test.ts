import { beforeEach, describe, expect, it } from "vitest";
import { resetLocalDbForTests, sql } from "../src/lib/db";
import { createTestUser } from "../src/lib/users";
import { createToken, issueTokenForTests } from "../src/lib/tokens";
import { handleApi } from "../src/lib/api";
import { invalidateCoreCache } from "../src/lib/core";
import { matchAllowedUrl, redirectAllowed } from "../src/lib/runner/allowlist";
import { saveRunnerSettings } from "../src/lib/runner/settings";

async function boot() {
  await resetLocalDbForTests();
  invalidateCoreCache();
}

async function call(path: string, token: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  headers.set("authorization", `Bearer ${token}`);
  if (init?.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const request = new Request(`http://vault.test/api/v1/${path}`, { ...init, headers });
  return handleApi(request, path.split("?")[0].split("/").filter(Boolean));
}

describe("desktop client api", () => {
  beforeEach(async () => {
    await boot();
  });

  it("matches allow-listed model URLs by scheme, host, and port", async () => {
    expect(matchAllowedUrl("https://api.openai.com/v1", []).url).toBe("https://api.openai.com/v1");
    expect(() => matchAllowedUrl("https://api.openai.com:444/v1", [])).toThrow();
    const saved = await saveRunnerSettings({
      allowedBaseUrls: [{ url: "http://127.0.0.1:11434/v1", sendKey: false }],
      baseUrl: "http://127.0.0.1:11434/v1",
      provider: "openai",
    });
    expect(saved.baseUrl).toBe("http://127.0.0.1:11434/v1");
    expect(saved.allowedBaseUrls[0].sendKey).toBe(false);
    expect(redirectAllowed("https://evil.example/v1", "http://127.0.0.1:11434/v1/chat/completions", saved.allowedBaseUrls)).toBe(false);
    await expect(saveRunnerSettings({ baseUrl: "http://127.0.0.1:11435/v1" })).rejects.toThrow();
  });

  it("honors desktop scopes, expiry, and session-only token minting", async () => {
    const alice = await createTestUser({ identity_sub: "alice-desk", name: "Alice" });
    const core = (await issueTokenForTests(alice, ["read:core"])).token;
    const overlay = (await issueTokenForTests(alice, ["read:overlay"])).token;
    expect((await call("notes/app-release", core)).status).toBe(200);
    expect((await call("personal", core)).status).toBe(403);
    expect((await call("personal", overlay)).status).toBe(200);
    expect((await call("notes/app-release", overlay)).status).toBe(403);
    const minted = await call("tokens", core, { method: "POST", body: JSON.stringify({ name: "nope", scopes: ["read:core"] }) });
    expect(minted.status).toBe(403);
    const expired = await createToken(alice, "old", ["read:core"], "test", new Date(Date.now() + 60_000).toISOString());
    await sql(`UPDATE api_tokens SET expires_at = $2 WHERE id = $1`, [expired.id, new Date(Date.now() - 1000).toISOString()]);
    expect((await call("vault", expired.token)).status).toBe(401);
  });

  it("syncs releases and reports overlay conflicts without overwriting", async () => {
    const alice = await createTestUser({ identity_sub: "alice-sync", name: "Alice" });
    const token = (await issueTokenForTests(alice, ["read:core", "read:overlay", "write:overlay", "run:flows"])).token;
    const releases = await (await call("releases", token)).json();
    expect(releases.items.map((item: { version: string }) => item.version)).toContain("v3");
    const manifest = await call("releases/v3/manifest", token);
    expect(manifest.status).toBe(200);
    const etag = manifest.headers.get("etag");
    const again = await call("releases/v3/manifest", token, { headers: { "if-none-match": etag || "" } });
    expect(again.status).toBe(304);
    const archive = await call("releases/v3/archive", token);
    expect(archive.status).toBe(200);
    expect(archive.headers.get("content-type")).toMatch(/zip/);

    const created = await (
      await call("sync/overlay", token, {
        method: "POST",
        body: JSON.stringify({ notes: [{ title: "Desk note", body: "from client" }] }),
      })
    ).json();
    const id = created.applied.notes[0];
    const first = created.notes.find((note: { id: string }) => note.id === id);
    await call(`personal/${id}`, token, { method: "PATCH", body: JSON.stringify({ body: "server edit" }) });
    const conflicted = await (
      await call("sync/overlay", token, {
        method: "POST",
        body: JSON.stringify({ notes: [{ id, title: "Desk note", body: "client edit", base_version: first.version }] }),
      })
    ).json();
    expect(conflicted.conflicts).toHaveLength(1);
    const kept = await (await call(`personal/${id}`, token)).json();
    expect(kept.body).toBe("server edit");
  });

  it("lets a run:flows token start a run and read the transcript", async () => {
    const alice = await createTestUser({ identity_sub: "alice-run-token", name: "Alice" });
    const token = (await issueTokenForTests(alice, ["run:flows", "read:core"])).token;
    const started = await call("runs", token, {
      method: "POST",
      body: JSON.stringify({ note_id: "modern-web-app-design", goal: "Walk the playbook", start_node: "s1" }),
    });
    expect([200, 400]).toContain(started.status);
    const run = started.status === 200 ? await started.json() : await (
      await call("runs", token, {
        method: "POST",
        body: JSON.stringify({ note_id: "modern-web-app-design", goal: "Walk the playbook" }),
      })
    ).json();
    expect(run.id).toBeTruthy();
    const transcript = await call(`runs/${run.id}/transcript`, token);
    expect(transcript.status).toBe(200);
    const events = await call(`runs/${run.id}/events`, token);
    expect(events.status).toBe(200);
    expect(await events.text()).toMatch(/event: progress/);
  });
});
