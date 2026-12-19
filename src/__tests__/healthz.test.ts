import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { GET } from "~/app/healthz/route";
import { releaseMarker } from "~/lib/release";

// The hosting rule: every product answers GET /healthz with its release, so a check from outside
// can tell a new deploy from the old one. The site has no database, so the release is all it checks.

describe("GET /healthz", () => {
  it("answers 200 with JSON naming the release, and is never cached", async () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^application\/json/);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ ok: true, release: releaseMarker() });
  });

  it("names the commit the build was made from, or says the build was local", () => {
    expect(releaseMarker({ RELEASE_SHA: "e2acd308ef6e71e7d0712ac9ad5d992071103f52" })).toBe("e2acd308ef6e71e7d0712ac9ad5d992071103f52");
    expect(releaseMarker({})).toBe("local");
    // Anything that is not a full commit id is not passed through to a public page.
    expect(releaseMarker({ RELEASE_SHA: "<script>" })).toBe("local");
  });

  it("gets the commit from the build: next.config.mjs bakes GITHUB_SHA into RELEASE_SHA", () => {
    const config = readFileSync(fileURLToPath(new URL("../../next.config.mjs", import.meta.url)), "utf8");
    expect(config).toMatch(/env: \{ RELEASE_SHA: process\.env\.GITHUB_SHA \?\? "" \}/);
  });
});
