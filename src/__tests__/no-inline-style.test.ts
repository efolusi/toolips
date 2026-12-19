import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The production policy has `style-src 'self'`: a browser refuses an inline style attribute. So no
// page or component may set one. The social card is the one exception: it is drawn into a PNG on
// the server and never reaches a browser as HTML.
const SRC = fileURLToPath(new URL("..", import.meta.url));
const ALLOWED = new Set(["lib/og-card.tsx"]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "__tests__" ? [] : files(path);
    return /\.tsx$/.test(name) ? [path] : [];
  });
}

describe("inline styles", () => {
  it("are set by no page or component the browser renders", () => {
    const offenders = files(SRC)
      .filter((path) => !ALLOWED.has(path.slice(SRC.length)))
      .filter((path) => /\sstyle=\{/.test(readFileSync(path, "utf8")))
      .map((path) => path.slice(SRC.length));
    expect(offenders).toEqual([]);
  });

  it("come from no Meridian Icon on a page: it writes one, so the banner and the error screen use none", () => {
    for (const file of ["components/FlashBanner.tsx", "app/error.tsx"]) {
      const text = readFileSync(join(SRC, file), "utf8");
      expect(text, file).not.toMatch(/<Icon\b|icon=\{/);
    }
  });
});
