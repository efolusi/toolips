import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LandingMain } from "~/components/Landing";
import { SAMPLES } from "~/lib/cli";
import { LOCALES } from "~/lib/i18n";

// The boxes of commands and output cut their lines: the command above the QR code at every width, and
// on a phone the hint of the second run before `--overwrite`, the word it promises. A command now
// breaks as in the install block, between words or after a slash in an address, on a line of its own
// with a hanging indent. Output lines break between words too; only a word wider than a phone (the
// checksum) still scrolls inside the box.

/** Every box of commands and output on the page: the markup of its <pre>. */
function boxes(markup: string): string[] {
  return [...markup.matchAll(/<pre class="tl-run__pre"[^>]*>([\s\S]*?)<\/pre>/g)].map((m) => m[1] ?? "");
}

/** The lines of a box: each command and each output line is one element of its own. */
function lines(box: string): { kind: string; html: string }[] {
  return box
    .split(/(?=<span class="tl-run__(?:cmd|ln)"[ >])/)
    .map((part) => /^<span class="(tl-run__cmd|tl-run__ln)"(?: data-indent="\d+")?>([\s\S]*)$/.exec(part))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => ({ kind: m[1] ?? "", html: m[2] ?? "" }));
}

const text = (html: string) =>
  html
    .replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, "")
    .replace(/<wbr\/?>/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

/** The pieces of a line a browser may not break: text between spaces and <wbr>. */
function unbreakable(html: string): string[] {
  return text(html.replace(/<wbr\/?>/g, " ")).split(" ").filter(Boolean);
}

/** About 28 characters of the mono face fit a line of the box on a 320px phone. */
const PHONE = 28;
const CHECKSUM = /^[0-9a-f]{64}$/;

describe.each(LOCALES)("the boxes of commands and output (%s)", (lang) => {
  const page = renderToStaticMarkup(<LandingMain locale={lang} />);
  const all = boxes(page);

  it("are the five the page shows: the QR code, the PDF, the second run, the checksum and the JSON", () => {
    expect(all).toHaveLength(5);
  });

  it("show each command on its own line, as typed, breaking only between words or after a slash", () => {
    const shown = all.flatMap((box) => lines(box).filter((l) => l.kind === "tl-run__cmd"));
    const commands = new Set(Object.values(SAMPLES).map((s) => s.command));
    expect(shown.length).toBeGreaterThanOrEqual(7);
    for (const line of shown) {
      expect(commands.has(text(line.html)), text(line.html)).toBe(true);
      expect(line.html, "a command keeps its prompt").toMatch(/aria-hidden="true"/);
      for (const piece of unbreakable(line.html)) expect(piece.length, piece).toBeLessThanOrEqual(PHONE);
    }
  });

  it("show the output line by line, as printed, and only a checksum is wider than a phone", () => {
    for (const run of Object.values(SAMPLES)) {
      const box = all.find((b) => lines(b).some((l) => text(l.html) === run.command));
      expect(box, run.command).toBeDefined();
    }
    const output = all.flatMap((box) => lines(box).filter((l) => l.kind === "tl-run__ln"));
    const printed = Object.values(SAMPLES).flatMap((s) => s.output.split("\n"));
    for (const line of output) expect(printed, text(line.html)).toContain(text(line.html));
    for (const line of output) {
      for (const piece of unbreakable(line.html)) if (!CHECKSUM.test(piece)) expect(piece.length, piece).toBeLessThanOrEqual(PHONE);
    }
  });

  it("mark an indented output line with its indent, so a wrapped line hangs under its own first word", () => {
    // JSON is indented: a wrapped line of a key two levels deep must not land where a key one level deep starts.
    for (const run of Object.values(SAMPLES)) {
      for (const line of run.output.split("\n")) {
        const spaces = /^ */.exec(line)?.[0].length ?? 0;
        if (spaces === 0) continue;
        expect(page, line).toContain(`<span class="tl-run__ln" data-indent="${spaces}">`);
      }
    }
  });

  it("keep the hint's command whole: `--overwrite` is never split", () => {
    const hint = all.flatMap((box) => lines(box)).find((l) => text(l.html).startsWith("Hint: "));
    expect(hint).toBeDefined();
    expect(unbreakable(hint?.html ?? "")).toContain("--overwrite`");
  });
});
