import { spawn, spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

async function waitFor(url: string) {
  for (let i = 0; i < 40; i++) {
    try {
      const response = await fetch(url);
      if (response.ok || response.status === 401) return;
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`server did not start: ${url}`);
}

describe("reference desktop client", () => {
  it("syncs a release and runs a flow through client_demo.py", async () => {
    const port = 3456;
    const child = spawn("npx", ["next", "dev", "--port", String(port)], {
      env: { ...process.env, PGLITE_MEMORY: "1", CURSOR_APP_ID: "", DATABASE_URL: "" },
      stdio: "ignore",
    });
    try {
      await waitFor(`http://127.0.0.1:${port}/api/v1/health`);
      const created = await fetch(`http://127.0.0.1:${port}/api/v1/tokens`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "demo",
          scopes: ["read:core", "read:overlay", "write:overlay", "run:flows"],
        }),
      });
      expect(created.status).toBe(200);
      const token = (await created.json()).token as string;
      const result = spawnSync("python3", ["scripts/client_demo.py"], {
        encoding: "utf8",
        env: { ...process.env, SCV_BASE: `http://127.0.0.1:${port}`, SCV_TOKEN: token },
      });
      expect(result.status, result.stdout + result.stderr).toBe(0);
      expect(result.stdout).toMatch(/"version": "v3"/);
    } finally {
      child.kill("SIGTERM");
    }
  }, 60000);
});
