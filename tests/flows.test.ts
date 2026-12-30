import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("flow inventory", () => {
  it("finds every expected flow and validates Flow Builder JSON", () => {
    const result = spawnSync("python3", ["scripts/verify_flows.py"], {
      encoding: "utf8",
    });
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.stdout).not.toMatch(/^MISSING\t/m);
    expect(result.stdout).toContain("abstraction-engine.flow.json");
    expect(result.stdout).toContain("modern-web-app-design.flow.json");
    expect(result.stdout).toContain("EXPECTED_SCRUB");
    expect(result.stdout).toMatch(/validator=PASS/);
  });
});
