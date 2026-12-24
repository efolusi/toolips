import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The stylesheet and the scripts carry a content hash in their name, so a
// browser and the edge keep them for a year. Workers Static Assets reads the
// headers from public/_headers, which OpenNext copies into the assets folder.
const headers = readFileSync(fileURLToPath(new URL("../../public/_headers", import.meta.url)), "utf8");

describe("static assets", () => {
  it("are cached for a year, immutable, under /_next/static/", () => {
    expect(headers).toMatch(/^\/_next\/static\/\*\n {2}Cache-Control: public, max-age=31536000, immutable$/m);
  });

  it("name no other path: a page leaves with the middleware's rule, asked again on every use (middleware.test.ts)", () => {
    const paths = headers.split("\n").filter((line) => line.startsWith("/"));
    expect(paths).toEqual(["/_next/static/*"]);
  });
});
