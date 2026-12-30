import { beforeEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resetLocalDbForTests, sql } from "../src/lib/db";
import { createTestUser } from "../src/lib/users";
import { issueTokenForTests } from "../src/lib/tokens";
import { handleApi } from "../src/lib/api";
import { handleMcp } from "../src/lib/mcp";
import { currentRelease, invalidateCoreCache, publishRelease } from "../src/lib/core";
import { sha256 } from "../src/lib/ids";

async function boot() {
  await resetLocalDbForTests();
  invalidateCoreCache();
}

async function call(path: string, token?: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (init?.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const request = new Request(`http://vault.test/api/v1/${path}`, { ...init, headers });
  const parts = path.split("?")[0].split("/").filter(Boolean);
  return handleApi(request, parts);
}

describe("shared core vault", () => {
  beforeEach(async () => {
    await boot();
  });

  it("rejects missing credentials", async () => {
    const missing = await call("vault");
    expect(missing.status).toBe(401);
    const wrong = await call("vault", "wrong");
    expect(wrong.status).toBe(401);
    const health = await call("health");
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ ok: true });
  });

  it("requires write scope to review staging and admin scope for other readers' items", async () => {
    const alice = await createTestUser({ identity_sub: "alice-stage", name: "Alice" });
    const bob = await createTestUser({ identity_sub: "bob-stage", name: "Bob", role: "admin" });
    const aliceWrite = (await issueTokenForTests(alice, ["read", "write", "write-staging"])).token;
    const aliceRead = (await issueTokenForTests(alice, ["read"])).token;
    const bobRead = (await issueTokenForTests(bob, ["read"])).token;
    const created = await (
      await call("staging", aliceWrite, {
        method: "POST",
        body: JSON.stringify({ kind: "note", title: "Draft", body: "Needs a person" }),
      })
    ).json();
    const readPromote = await call(`staging/${created.id}/review`, aliceRead, {
      method: "POST",
      body: JSON.stringify({ decision: "promote" }),
    });
    expect(readPromote.status).toBe(403);
    const adminReadPromote = await call(`staging/${created.id}/review`, bobRead, {
      method: "POST",
      body: JSON.stringify({ decision: "promote" }),
    });
    expect(adminReadPromote.status).toBe(403);
    const promoted = await call(`staging/${created.id}/review`, aliceWrite, {
      method: "POST",
      body: JSON.stringify({ decision: "promote" }),
    });
    expect(promoted.status).toBe(200);
  });

  it("keeps admin APIs closed to ordinary readers", async () => {
    const reader = await createTestUser({ identity_sub: "reader", name: "Reader", role: "user" });
    const token = (await issueTokenForTests(reader, ["read", "write"])).token;
    const health = await call("admin/health", token);
    expect(health.status).toBe(403);
    const users = await call("admin/users", token);
    expect(users.status).toBe(403);
    const runner = await call("admin/runner", token);
    expect(runner.status).toBe(403);
  });

  it("seeds staged playbooks, the v3 flows, and keeps hashes honest", async () => {
    const alice = await createTestUser({ identity_sub: "alice", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "write", "admin"])).token;
    const vault = await (await call("vault", token)).json();
    expect(vault.version).toBe("v3");
    expect(vault.core).toHaveLength(29);
    expect(vault.core.every((n: { status: string }) => n.status === "staged")).toBe(true);
    expect(vault.core.map((n: { id: string }) => n.id)).toEqual(
      expect.arrayContaining([
        "heutagogy-v2-loop",
        "pte-optimization",
        "manual-coding-python",
        "heutagogy-manuals-all",
        "modern-web-app-design",
        "meaning-preserving-document-translation",
        "code-translation-with-function-map",
        "studio-grade-song-creation-comfyui",
        "abstraction-engine",
      ]),
    );
    expect(vault.bundles).toHaveLength(4);
    expect(vault.bundles.map((b: { name: string }) => b.name)).toContain("new-flows-dec29-all.flow.json");
    const webFlow = await call("notes/modern-web-app-design/flow", token);
    expect(webFlow.status).toBe(200);
    const engine = await (await call("notes/abstraction-engine", token)).json();
    expect(engine.title).toBe("Abstraction engine");
    expect(JSON.stringify(engine)).not.toMatch(/\bstak\b/i);
    const release = await currentRelease();
    for (const [name, expected] of Object.entries(release.manifest.files)) {
      expect(sha256(release.files[name])).toBe(expected);
    }
    const md = await readFile("releases/v1/Core/knowledge/obsidian-agentic-second-brain.md", "utf8");
    const flow = await readFile("releases/v1/_Attachments/flows/obsidian-agentic-second-brain.flow.json", "utf8");
    expect(md).not.toMatch(/the owner|the organization|your own server/);
    expect(flow).not.toMatch(/the owner|your own server|your own computers/);
    const loop = await readFile("releases/v2/_Attachments/flows/heutagogy-v2-loop.flow.json", "utf8");
    const pte = await readFile("releases/v2/_Attachments/flows/pte-optimization.flow.json", "utf8");
    expect(loop).not.toMatch(/the owner/);
    expect(pte).not.toMatch(/the owner/);
    const ptePage = await readFile("releases/v2/Core/pte-optimization/pte-optimization.md", "utf8");
    const pythonPage = await readFile("releases/v2/Core/heutagogy-v2/manual-coding-python.md", "utf8");
    expect(ptePage).toMatch(/91\.67%/);
    expect(ptePage).not.toMatch(/the owner|the organization/);
    expect(pythonPage).toMatch(/python\.run/);
    expect(pythonPage).not.toMatch(/the owner|the organization/);
    const consult = await (await call("manuals/consult?domain_key=coding/python&q=traceback", token)).json();
    expect(consult.cards[0].id).toBe("python.run");
    const bundle = await call("bundles/all-10-playbooks.flow.json", token);
    expect(bundle.status).toBe(200);
    const flows = await call("admin/housekeeping", token, { method: "POST", body: JSON.stringify({ kind: "flows" }) });
    expect(flows.status).toBe(200);
    const report = await flows.json();
    expect(report.findings.filter((f: { check: string }) => f.check === "flow")).toEqual([]);
  });

  it("isolates personal notes, annotations, tokens, and search", async () => {
    const alice = await createTestUser({ identity_sub: "alice", name: "Alice" });
    const bob = await createTestUser({ identity_sub: "bob", name: "Bob" });
    const a = (await issueTokenForTests(alice, ["read", "write"])).token;
    const b = (await issueTokenForTests(bob, ["read", "write"])).token;

    const noteRes = await call("personal", a, {
      method: "POST",
      body: JSON.stringify({ title: "Private", body: "aliceonlyword" }),
    });
    expect(noteRes.status).toBe(200);
    const note = await noteRes.json();

    const annRes = await call("annotations", a, {
      method: "POST",
      body: JSON.stringify({ target: "app-release", body: "aliceonlyword supabase" }),
    });
    expect(annRes.status).toBe(200);
    const ann = await annRes.json();

    expect((await call(`personal/${note.id}`, a)).status).toBe(200);
    expect((await call(`personal/${note.id}`, b)).status).toBe(404);
    expect((await call(`personal/${note.id}`, b, { method: "DELETE" })).status).toBe(404);
    expect((await call(`annotations/${ann.id}`, b)).status).toBe(404);

    const aliceSearch = await (await call("search?q=aliceonlyword", a)).json();
    const bobSearch = await (await call("search?q=aliceonlyword", b)).json();
    expect(aliceSearch.results.length).toBeGreaterThanOrEqual(2);
    expect(bobSearch.results).toEqual([]);

    const bobNote = await (await call("notes/app-release", b)).json();
    expect(bobNote.annotations).toEqual([]);
    const bobVault = await (await call("vault", b)).json();
    expect(bobVault.personal).toEqual([]);

    const aliceTokens = await (await call("tokens", a)).json();
    const bobTokens = await (await call("tokens", b)).json();
    expect(aliceTokens.items.length).toBe(1);
    expect(bobTokens.items.every((t: { prefix: string }) => t.prefix !== aliceTokens.items[0].prefix || bobTokens.items.length === 1)).toBe(true);
    expect(bobTokens.items.find((t: { id: string }) => t.id === aliceTokens.items[0].id)).toBeUndefined();

    const zipA = Buffer.from(await (await call("export", a)).arrayBuffer());
    const zipB = Buffer.from(await (await call("export", b)).arrayBuffer());
    expect(zipA.includes(Buffer.from("aliceonlyword"))).toBe(true);
    expect(zipB.includes(Buffer.from("aliceonlyword"))).toBe(false);
  });

  it("keeps annotations across a core update and flags them for review", async () => {
    const alice = await createTestUser({ identity_sub: "alice", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "write", "admin"])).token;
    const created = await (
      await call("annotations", token, {
        method: "POST",
        body: JSON.stringify({ target: "app-release", body: "Keep this" }),
      })
    ).json();
    expect(created.review).toBe("unchanged");

    const release = await currentRelease();
    const path = release.manifest.notes["app-release"].path;
    const updated = `${release.files[path]}\nUpdated in v2.\n`;
    const hash = sha256(updated);
    const manifest = structuredClone(release.manifest);
    manifest.version = "v-review";
    manifest.files[path] = hash;
    await sql(`INSERT INTO core_releases (version, manifest) VALUES ($1, $2::jsonb)`, ["v-review", JSON.stringify(manifest)]);
    for (const [filePath, content] of Object.entries(release.files)) {
      const body = filePath === path ? updated : content;
      await sql(`INSERT INTO core_files (version, path, content, sha256) VALUES ($1, $2, $3, $4)`, [
        "v-review",
        filePath,
        body,
        manifest.files[filePath] || sha256(body),
      ]);
    }
    await publishRelease("v-review");
    const after = await (await call(`annotations/${created.id}`, token)).json();
    expect(after.body).toBe("Keep this");
    expect(after.review).toBe("changed");

    delete manifest.notes["app-release"];
    await sql(`UPDATE core_releases SET manifest = $2::jsonb WHERE version = $1`, ["v-review", JSON.stringify(manifest)]);
    invalidateCoreCache();
    const missing = await (await call(`annotations/${created.id}`, token)).json();
    expect(missing.review).toBe("missing");
    const zip = Buffer.from(await (await call("export", token)).arrayBuffer());
    expect(zip.includes(Buffer.from("Keep this"))).toBe(true);
  });

  it("lets agents write only to staging and search through MCP", async () => {
    const alice = await createTestUser({ identity_sub: "alice", name: "Alice" });
    const token = (await issueTokenForTests(alice, ["read", "write-staging"])).token;
    const actor = {
      user: alice,
      kind: "token" as const,
      scopes: ["read", "write-staging"],
    };
    const listed = await handleMcp(actor, { jsonrpc: "2.0", id: 1, method: "tools/list" });
    const names = (listed as { result: { tools: { name: string }[] } }).result.tools.map((t) => t.name);
    expect(names).toContain("search_notes");
    expect(names).toContain("create_staged_note");
    expect(names).not.toContain("delete_note");

    const search = await handleMcp(actor, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "search_notes", arguments: { query: "supabase" } },
    });
    expect(JSON.stringify(search)).toMatch(/supabase/i);

    const staged = await handleMcp(actor, {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "create_staged_note", arguments: { title: "Draft", body: "Needs review" } },
    });
    expect(JSON.stringify(staged)).toMatch(/staged/);

    const personal = await (await call("personal", token)).json();
    expect(personal.items).toEqual([]);

    const denied = await call("personal", token, {
      method: "POST",
      body: JSON.stringify({ title: "Nope", body: "direct write" }),
    });
    expect(denied.status).toBe(403);
  });

  it("runs housekeeping link checks without crashing", async () => {
    const alice = await createTestUser({ identity_sub: "alice", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "admin"])).token;
    const links = await call("admin/housekeeping", token, { method: "POST", body: JSON.stringify({ kind: "links" }) });
    expect(links.status).toBe(200);
    const all = await call("admin/housekeeping", token, { method: "POST", body: JSON.stringify({ kind: "all" }) });
    expect(all.status).toBe(200);
  });
});
