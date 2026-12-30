import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { chromeArgs, isLocal } from "../../scripts/walk/chrome.mjs";

// The browser job (scripts/walk/, CI job browser-checks) without a browser: Chrome's sandbox is off only for the local
// preview, every wait is a condition with a time limit, and every check runs under a time limit of its own.

const WALK = fileURLToPath(new URL("../../scripts/walk/", import.meta.url));
const read = (name: string) => readFileSync(`${WALK}${name}`, "utf8");

describe("Chrome's sandbox", () => {
  it("is off on a CI runner only for the local preview, also when --base names it", () => {
    const on = (base: string, platform: NodeJS.Platform = "linux", ci = true) => !chromeArgs(9333, "/tmp/p", { local: isLocal(base), platform, ci }).includes("--no-sandbox");
    expect(on("http://127.0.0.1:8787")).toBe(false);
    expect(on("http://localhost:8787")).toBe(false);
    expect(on("https://toolips.efolusi.com")).toBe(true);
    expect(on("https://dev.toolips.efolusi.com")).toBe(true);
    expect(on("http://127.0.0.1:8787", "darwin")).toBe(true);
    expect(on("http://127.0.0.1:8787", "linux", false)).toBe(true);
  });
});

describe("the checks", () => {
  const checks = readdirSync(WALK).filter((f) => f.endsWith(".mjs") && !["chrome.mjs", "wait.mjs", "png.mjs", "run-all.mjs"].includes(f));

  it.each(checks)("%s waits for a condition, never for a fixed time", (name) => {
    expect(read(name)).not.toMatch(/sleep\(|setTimeout\(/);
  });

  it("each run under a time limit, and the touch pass runs at 390 px without a hover pointer", () => {
    const runAll = read("run-all.mjs");
    expect(runAll).toMatch(/const CHECK_TIMEOUT_MS = /);
    expect(runAll).toMatch(/child\.kill\("SIGKILL"\)/);
    expect(runAll).toMatch(/WALK_TOUCH: "1"/);
    const wait = read("wait.mjs");
    expect(wait).toContain('{ name: "hover", value: "none" }');
    expect(wait).toContain('{ name: "pointer", value: "coarse" }');
    expect(wait).toContain("TOUCH ? [390] : widths");
    // a scroll-driven animation (Meridian's table fade) runs as long as its scroller exists: rest counts time-based ones only
    expect(wait).toContain("a.timeline instanceof DocumentTimeline");
    expect(runAll).toContain("const CHECK_TIMEOUT_MS = 5 * 60 * 1000;");
    expect(runAll).toContain('const LONG_CHECKS = { "table-divider-check": 20 * 60 * 1000, "accessibility-check": 15 * 60 * 1000 };');
    expect(runAll).toContain("const limit = LONG_CHECKS[script] ?? CHECK_TIMEOUT_MS;");
  });
});
