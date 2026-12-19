import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { CONTACT_EMAIL, EFOLUSI_ADDRESS, SITE_ADDRESS } from "../addresses";

// toolips.xyz and its subdomains are dead (the hosts answer 526). No page,
// metadata, legal text, README or content file may name them. Tests are not
// scanned: a test may name an old host to prove it is refused.

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const OLD_HOST = /toolips\.(?:xyz|dev)\b/gi;
const TEXT_FILE = /\.(?:tsx?|mjs|md|mdx|json|jsonc|txt|html|css|svg|xml)$/;

function walk(path: string, out: string[] = []): string[] {
  if (!statSync(path).isDirectory()) {
    if (TEXT_FILE.test(path)) out.push(path);
    return out;
  }
  for (const name of readdirSync(path)) {
    if (name === "__tests__" || name === "node_modules" || name.startsWith(".")) continue;
    walk(join(path, name), out);
  }
  return out;
}

const scanned = [
  ...walk(join(ROOT, "src")),
  ...walk(join(ROOT, "public")),
  join(ROOT, "README.md"),
].filter((f) => !/\.test\.tsx?$/.test(f));

describe("no user-facing source names a dead toolips.xyz host", () => {
  it("scans the pages, the config and the README", () => {
    expect(scanned.length).toBeGreaterThan(20);
  });

  it("finds no old host anywhere", () => {
    const hits: string[] = [];
    for (const file of scanned) {
      const rel = relative(ROOT, file);
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (OLD_HOST.test(line)) hits.push(`${rel}:${i + 1}: ${line.trim().slice(0, 100)}`);
          OLD_HOST.lastIndex = 0;
        });
    }
    expect(hits).toEqual([]);
  });
});

describe("the product addresses", () => {
  it("name efolusi.com", () => {
    expect(SITE_ADDRESS).toBe("https://toolips.efolusi.com");
    expect(EFOLUSI_ADDRESS).toBe("https://efolusi.com");
    expect(CONTACT_EMAIL.endsWith("@efolusi.com")).toBe(true);
  });
});
