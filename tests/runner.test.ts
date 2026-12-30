import { beforeEach, describe, expect, it } from "vitest";
import { resetLocalDbForTests } from "../src/lib/db";
import { createTestUser } from "../src/lib/users";
import { issueTokenForTests } from "../src/lib/tokens";
import { handleApi } from "../src/lib/api";
import { handleMcp } from "../src/lib/mcp";
import { invalidateCoreCache } from "../src/lib/core";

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

const decisionFlow = {
  format: "flow/2",
  name: "Branch demo",
  start: "t",
  nodes: [
    { id: "t", type: "trigger", text: "When the demo starts" },
    { id: "d", type: "decision", text: "Which path?", branches: ["Yes", "No"] },
    { id: "y", type: "step", text: "Take the yes path", parent: "d", branch: 0 },
    { id: "n", type: "step", text: "Take the no path", parent: "d", branch: 1 },
    { id: "e", type: "end", text: "Stop" },
  ],
  edges: [],
};

const parallelFlow = {
  format: "flow/2",
  name: "Parallel demo",
  start: "t",
  nodes: [
    { id: "t", type: "trigger", text: "When the demo starts" },
    { id: "p", type: "parallel", text: "At the same time", branches: ["Left", "Right"], join: "all" },
    { id: "l", type: "step", text: "Do the left path", parent: "p", branch: 0 },
    { id: "r", type: "step", text: "Do the right path", parent: "p", branch: 1 },
    { id: "e", type: "end", text: "Stop" },
  ],
  edges: [],
};

const loopFlow = {
  format: "flow/2",
  name: "Loop demo",
  start: "t",
  nodes: [
    { id: "t", type: "trigger", text: "When the demo starts" },
    { id: "d", type: "decision", text: "Keep going?", branches: ["Again", "Done"] },
    { id: "s", type: "step", text: "Do another round", parent: "d", branch: 0 },
    { id: "g", type: "goto", text: "Go back (up to 2 rounds)", parent: "d", branch: 0, goto: "d" },
    { id: "e", type: "end", text: "Stop", parent: "d", branch: 1 },
  ],
  edges: [{ from: "g", to: "d", type: "loop" }],
};

describe("flow runner", () => {
  beforeEach(boot);

  it("chooses a decision branch and explains why", async () => {
    const alice = await createTestUser({ identity_sub: "alice-run", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "write"])).token;
    const response = await call("runs", token, {
      method: "POST",
      body: JSON.stringify({ note_id: "inline", goal: "finish", flow: decisionFlow, choices: { d: "No" } }),
    });
    expect(response.status).toBe(200);
    const run = await response.json();
    expect(run.status).toBe("completed");
    const text = run.transcript.map((item: { summary: string }) => item.summary).join("\n");
    expect(text).toMatch(/No/);
    expect(text).toMatch(/Take the no path/);
    expect(text).not.toMatch(/Take the yes path/);
    expect(run.report_note_id).toBeTruthy();
  });

  it("joins parallel paths before continuing", async () => {
    const alice = await createTestUser({ identity_sub: "alice-par", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "write"])).token;
    const run = await (await call("runs", token, { method: "POST", body: JSON.stringify({ goal: "both", flow: parallelFlow }) })).json();
    expect(run.status).toBe("completed");
    const text = run.transcript.map((item: { summary: string }) => item.summary).join("\n");
    expect(text).toMatch(/left path/);
    expect(text).toMatch(/right path/);
    expect(text).toMatch(/Stop/);
  });

  it("bounds a loop and stops instead of repeating forever", async () => {
    const alice = await createTestUser({ identity_sub: "alice-loop", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "write"])).token;
    const run = await (
      await call("runs", token, {
        method: "POST",
        body: JSON.stringify({ goal: "loop", flow: loopFlow, choices: { d: ["Again", "Again", "Again", "Again"] } }),
      })
    ).json();
    expect(run.status).toBe("completed");
    const rounds = run.transcript.filter((item: { summary: string }) => /round \d+ of 2/.test(item.summary));
    expect(rounds.length).toBe(2);
    expect(run.transcript.some((item: { summary: string }) => /Loop bound reached/.test(item.summary))).toBe(true);
  });

  it("pauses for a person and resumes from stored state", async () => {
    const alice = await createTestUser({ identity_sub: "alice-wait", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "write"])).token;
    const flow = {
      format: "flow/2",
      name: "Wait demo",
      start: "t",
      nodes: [
        { id: "t", type: "trigger", text: "When the demo starts" },
        { id: "w", type: "wait", text: "Wait 3 days" },
        { id: "e", type: "end", text: "Stop" },
      ],
      edges: [],
    };
    const started = await (await call("runs", token, { method: "POST", body: JSON.stringify({ goal: "wait", flow }) })).json();
    expect(started.status).toBe("waiting_human");
    const again = await (await call(`runs/${started.id}`, token)).json();
    expect(again.status).toBe("waiting_human");
    expect(again.pending.question).toMatch(/Wait 3 days/);
    const resumed = await (
      await call(`runs/${started.id}/answer`, token, { method: "POST", body: JSON.stringify({ answer: "waited", done: true }) })
    ).json();
    expect(resumed.status).toBe("completed");
  });

  it("does not run a risky tool until it is approved", async () => {
    const alice = await createTestUser({ identity_sub: "alice-shell", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "write"])).token;
    const flow = {
      format: "flow/2",
      name: "Shell demo",
      start: "t",
      nodes: [
        { id: "t", type: "trigger", text: "When the demo starts" },
        { id: "s", type: "step", text: "Run shell: echo should-not-run" },
        { id: "e", type: "end", text: "Stop" },
      ],
      edges: [],
    };
    const started = await (await call("runs", token, { method: "POST", body: JSON.stringify({ goal: "shell", flow }) })).json();
    expect(started.status).toBe("waiting_approval");
    expect(started.transcript.some((item: { kind: string; summary: string }) => item.kind === "tool" && /shell/.test(item.summary))).toBe(false);
    const denied = await (
      await call(`runs/${started.id}/approve`, token, { method: "POST", body: JSON.stringify({ approve: false }) })
    ).json();
    expect(denied.status).toBe("completed");
    expect(denied.transcript.some((item: { summary: string }) => /Denied shell/.test(item.summary))).toBe(true);
    expect(denied.transcript.some((item: { kind: string }) => item.kind === "tool")).toBe(false);
  });

  it("pauses for review when a per-run budget is used up, then continues after the budget is raised", async () => {
    const alice = await createTestUser({ identity_sub: "alice-budget", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "write"])).token;
    const started = await (
      await call("runs", token, {
        method: "POST",
        body: JSON.stringify({ note_id: "inline", goal: "finish", flow: decisionFlow, choices: { d: "Yes" }, max_steps: 2 }),
      })
    ).json();
    expect(started.status).toBe("paused");
    expect(started.report_note_id).toBeFalsy();
    expect(started.transcript.some((item: { kind: string; summary: string }) => item.kind === "budget" && /Paused for review/.test(item.summary))).toBe(true);
    const resumed = await (
      await call(`runs/${started.id}/resume`, token, { method: "POST", body: JSON.stringify({ max_steps: 20 }) })
    ).json();
    expect(resumed.status).toBe("completed");
    expect(resumed.budget.maxSteps).toBe(20);
  });

  it("lets the heutagogy closed loop finish under the default budget", async () => {
    const alice = await createTestUser({ identity_sub: "alice-heut", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "write", "write-staging"])).token;
    const run = await (
      await call("runs", token, {
        method: "POST",
        body: JSON.stringify({
          note_id: "heutagogy-v2-loop",
          flow_name: "Heutagogy v2 Closed Loop",
          goal: "Walk the playbook",
          context: "pick",
        }),
      })
    ).json();
    expect(run.status).toBe("completed");
    expect(run.steps).toBeGreaterThan(400);
    expect(run.steps).toBeLessThan(800);
    expect(run.transcript.some((item: { summary: string }) => /round 40 of 40/.test(item.summary))).toBe(true);
  }, 30000);

  it("only accepts the official OpenAI model address", async () => {
    const alice = await createTestUser({ identity_sub: "alice-runner-admin", name: "Alice", role: "admin" });
    const token = (await issueTokenForTests(alice, ["read", "admin"])).token;
    const rejected = await call("admin/runner", token, {
      method: "PUT",
      body: JSON.stringify({ provider: "openai", baseUrl: "https://example.invalid/v1" }),
    });
    expect(rejected.status).toBe(400);
    const saved = await call("admin/runner", token, {
      method: "PUT",
      body: JSON.stringify({ provider: "openai", baseUrl: "https://api.openai.com/v1" }),
    });
    expect(saved.status).toBe(200);
    expect((await saved.json()).baseUrl).toBe("https://api.openai.com/v1");
  });

  it("keeps lessons inside one user and one flow", async () => {
    const alice = await createTestUser({ identity_sub: "alice-lesson", name: "Alice", role: "admin" });
    const bob = await createTestUser({ identity_sub: "bob-lesson", name: "Bob" });
    const a = (await issueTokenForTests(alice, ["read", "write"])).token;
    const b = (await issueTokenForTests(bob, ["read", "write"])).token;
    const first = await (
      await call("runs", a, { method: "POST", body: JSON.stringify({ note_id: "inline", goal: "learn", flow: decisionFlow, choices: { d: "Yes" } }) })
    ).json();
    expect(first.status).toBe("completed");
    await call("lessons", a, {
      method: "POST",
      body: JSON.stringify({ flow_key: first.flow_key, body: "Alice secret lesson for branch demo", kind: "correction" }),
    });
    const bobPeek = await call(`runs/${first.id}`, b);
    expect(bobPeek.status).toBe(404);
    const bobLessons = await (await call("lessons", b)).json();
    expect(JSON.stringify(bobLessons)).not.toMatch(/Alice secret lesson/);
    const again = await (
      await call("runs", a, { method: "POST", body: JSON.stringify({ note_id: "inline", goal: "learn again", flow: decisionFlow, choices: { d: "Yes" } }) })
    ).json();
    expect(again.lessons_used.some((lesson: { body: string }) => /Alice secret lesson/.test(lesson.body))).toBe(true);
    const other = await (
      await call("runs", a, { method: "POST", body: JSON.stringify({ note_id: "inline", goal: "other", flow: parallelFlow }) })
    ).json();
    expect(other.lessons_used.some((lesson: { body: string }) => /Alice secret lesson/.test(lesson.body))).toBe(false);
    const mcp = await handleMcp(
      { user: alice, kind: "token", scopes: ["read", "write"] },
      { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_flow_run", arguments: { id: again.id } } },
    );
    expect(JSON.stringify(mcp)).toMatch(/learn again/);
  });
});
