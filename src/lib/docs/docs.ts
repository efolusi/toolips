// The docs as one list of pages in each language: what the side list, the search, the pages, the sitemap, llms.txt
// and the structured data all read. The guides are written by hand (guides.ts); every command page and the error
// codes come from the command line at the tag in reference.json (scripts/docs-gen.mjs).

import { say } from "../facts";
import { dictionaries, type Locale } from "../i18n";
import { GUIDES, GUIDES_UPDATED, type GuideSlug } from "./guides";
import networkRuns from "../cli-fixtures/network-runs.json";
import reference from "./reference.json";
import referenceId from "./reference-id.json";
import { commandSlug, GUIDE_SLUGS, REFERENCE_SLUGS } from "./slugs.mjs";

export type Flag = { name: string; shorthand?: string; type: string; default: string; usage: string; tier_when?: string };
export type Command = { path: string; id: string; type?: string; use: string; short: string; tier: string; results?: boolean; needs?: string; flags: Flag[] };
export type ErrorCode = { code: string; exit: number };

/** What the generator wrote: the tag and commit it read, and what that binary printed. */
export const REFERENCE = reference as { tag: string; commit: string; date: string; global_flags: Flag[]; commands: Command[]; codes: ErrorCode[]; examples: Record<string, { command: string; output: string | null; engine?: true }> };

/**
 * Dated runs of network and web commands, which the generator never runs (scripts/network-runs.mjs). Their answers
 * change over time, so a page shows the run with its day. A command with no run here keeps the command only.
 */
export const NETWORK_RUNS = networkRuns as Record<string, { command: string; tag: string; date: string; output: string }>;

/** The groups of the side list, in order. A command type is its own group, the built-ins come last. */
export const COMMAND_GROUPS = ["document", "image", "file", "archive", "data", "text", "time", "number", "video", "audio", "network", "web", "security", "agent", "snippet", "config", "engine", "builtin"] as const;
export type DocsGroup = "start" | "guides" | "reference" | (typeof COMMAND_GROUPS)[number];
export const DOCS_GROUPS: readonly DocsGroup[] = ["start", "guides", "reference", ...COMMAND_GROUPS];

const START: readonly GuideSlug[] = ["install", "first-use"];

export type DocsPage = {
  slug: string;
  group: DocsGroup;
  title: string;
  description: string;
  kind: "guide" | "output" | "errors" | "command";
  /** The day the content last changed: the guides' date, or the date of the tag's commit for the reference. */
  updated: string;
  command?: Command;
};

/** A text the command line printed in English, in the page's language. */
export function commandShort(lang: Locale, command: Command): string {
  return lang === "en" ? command.short : (referenceId.commands as Record<string, string>)[command.path]!;
}
export function flagUsage(lang: Locale, flag: Flag): string {
  return lang === "en" ? flag.usage : (referenceId.flags as Record<string, string>)[flag.usage]!;
}

/** The meta description of a command page: the first of four lengths that fits 110 to 160 characters (a test holds
    every command page to that range). */
function commandDescription(lang: Locale, command: Command): string {
  const t = dictionaries[lang].docsPages.cmd;
  const extra = { short: commandShort(lang, command), path: command.path };
  const options = [t.description, t.descriptionLong, t.descriptionShort, t.descriptionMin].map((text) => say(lang, text, extra));
  return options.find((text) => text.length >= 110 && text.length <= 160) ?? options[0]!;
}

/** Every docs page in one language, in the order of the side list (and of previous and next). */
export function docsPages(lang: Locale): DocsPage[] {
  const t = dictionaries[lang].docsPages;
  const guide = (slug: GuideSlug, group: DocsGroup): DocsPage => ({ slug, group, title: GUIDES[slug][lang].title, description: GUIDES[slug][lang].description, kind: "guide", updated: GUIDES_UPDATED });
  const commands = REFERENCE.commands.map(
    (command): DocsPage => ({
      slug: commandSlug(command.path),
      group: (command.type ?? "builtin") as DocsGroup,
      title: `toolips ${command.path}`,
      description: commandDescription(lang, command),
      kind: "command",
      updated: REFERENCE.date,
      command,
    }),
  );
  const pages: DocsPage[] = [
    ...START.map((slug) => guide(slug, "start")),
    ...GUIDE_SLUGS.filter((slug) => !START.includes(slug)).map((slug) => guide(slug, "guides")),
    { slug: REFERENCE_SLUGS[0]!, group: "reference", title: t.output.title, description: t.output.description, kind: "output", updated: GUIDES_UPDATED },
    { slug: REFERENCE_SLUGS[1]!, group: "reference", title: t.errors.title, description: t.errors.description, kind: "errors", updated: REFERENCE.date },
    ...commands,
  ];
  return DOCS_GROUPS.flatMap((group) => pages.filter((page) => page.group === group));
}

/** The name of a group in the side list and the search. */
export function groupName(lang: Locale, group: DocsGroup): string {
  const t = dictionaries[lang].docsPages.groups;
  if (group === "start" || group === "guides" || group === "reference" || group === "builtin") return t[group];
  return `toolips ${group}`;
}

/** One page with the pages before and after it. */
export function docsPage(lang: Locale, slug: string): { page: DocsPage; previous: DocsPage | null; next: DocsPage | null } | null {
  const pages = docsPages(lang);
  const at = pages.findIndex((page) => page.slug === slug);
  if (at < 0) return null;
  return { page: pages[at]!, previous: pages[at - 1] ?? null, next: pages[at + 1] ?? null };
}

/** The error codes of one exit code, in the order the command line defines them. */
export function codesOfExit(exit: number): string[] {
  return REFERENCE.codes.filter((c) => c.exit === exit).map((c) => c.code);
}

/** The pieces of a sentence: text, `code` and [a link](slug). */
export type Piece = { text: string } | { code: string } | { link: string; slug: string };
export function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  const re = /`([^`]+)`|\[([^\]]+)\]\(([a-z0-9-]+)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index) });
    out.push(m[1] !== undefined ? { code: m[1] } : { link: m[2]!, slug: m[3]! });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
