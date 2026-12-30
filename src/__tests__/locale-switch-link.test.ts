import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// /en/x and /id/x are two builds of one route under src/app/[lang]. A cross-language link must be a full document
// load (the header's language button is Meridian's plain <a>, src/__tests__/header-standard.test.tsx): the theme script, <html lang> and the language cookie (src/middleware.ts) all come with the document.
const SRC = fileURLToPath(new URL("..", import.meta.url));

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : sources(p);
    return /\.tsx$/.test(e.name) ? [p] : [];
  });
}

describe("cross-locale links", () => {
  it("no next/link anywhere targets the other locale", () => {
    const offenders = sources(SRC).filter((file) => {
      const src = readFileSync(file, "utf8");
      // <Link ... href={localizedPath(other…)} or otherLocale(...) inside a Link href
      return /<Link\b[^>]*href=\{[^}]*(localizedPath\(\s*other|otherLocale\()/s.test(src);
    });
    expect(offenders).toEqual([]);
  });
});
