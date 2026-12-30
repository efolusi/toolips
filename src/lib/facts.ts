// The facts the sentences of the site name, in one place for both languages.
//
// A sentence in src/lib/words.ts names a count, the version, the licence or a list (platforms, AI agents) only as a
// token; `say` fills it from here. So the two languages, and every page, show the same count.
// src/lib/__tests__/claims.test.ts checks each fact against the release the site names: its README, `--help`,
// `toolips schema` and install.sh at its commit (src/lib/cli-fixtures).

import { CONTACT_EMAIL } from "./addresses";
import { AVAILABLE_TOOLS } from "./catalog";
import { AGENT_COMMAND, BUILT_INS, CHECKED_RELEASE, COMMAND_TYPES, COMMANDS, LICENSE_NAME, PDF_SHOW_RUN_DATE, TLS_RUN_DATE } from "./cli";
import { fill } from "./fill";
import type { Locale } from "./locales";

export { AVAILABLE_TOOLS, KINDS, type CatalogKind, type CatalogTool } from "./catalog";

/** The systems the install line installs on (install.sh: `linux | darwin`). */
export const PLATFORMS = ["macOS (darwin)", "Linux"] as const;

/** The processors it installs for (install.sh: `amd64`, `arm64`). */
export const CPUS = ["amd64", "arm64"] as const;

/** The systems the release has archives for (the release's files). */
export const SYSTEMS = ["darwin (macOS)", "linux", "windows"] as const;

/** The agents `toolips agent skill install` teaches (README, Commands table). */
export const AGENTS = ["Claude Code", "Codex", "Cursor", "Gemini CLI"] as const;

/** What is coming soon beside the command line: the one list the pricing page names, in the words the terms use
    (src/lib/legal; a test holds the two equal). */
export const COMING = {
  en: ["a web app", "apps for Mac, iPhone and iPad", "a hosted service"],
  id: ["aplikasi web", "aplikasi untuk Mac, iPhone, dan iPad", "layanan daring"],
} as const;

/** The exit codes of the release, 0 to the last (README, "Exit codes"). */
export const EXIT_CODES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

/** The commands of one type, in the catalog's order, without the type: `pdf merge` for `document pdf merge`. */
export function groupCommands(type: (typeof COMMAND_TYPES)[number]): string[] {
  if (type === "agent") return [AGENT_COMMAND.slice(type.length + 1)];
  // snippet, config and engine are about Toolips itself, not tools of the catalog: their commands come from the release.
  const paths = type === "snippet" || type === "config" || type === "engine" ? COMMANDS.filter((c) => c.type === type).map((c) => c.path) : AVAILABLE_TOOLS.map((tool) => tool.cmd!).filter((cmd) => cmd.startsWith(`${type} `));
  return paths.map((path) => path.slice(type.length + 1));
}

/**
 * A list as a sentence writes it: "a, b and c" in English, "a, b, dan c" in Indonesian (EYD V puts a comma before
 * `dan` in a list of three or more).
 */
export function list(lang: Locale, items: readonly string[]): string {
  if (items.length < 2) return items.join("");
  const head = items.slice(0, -1).join(", ");
  const last = items[items.length - 1];
  if (lang === "en") return `${head} and ${last}`;
  return items.length === 2 ? `${head} dan ${last}` : `${head}, dan ${last}`;
}

/** The value of every token a sentence may hold, in one language. */
export function facts(lang: Locale): Record<string, string | number> {
  return {
    n: AVAILABLE_TOOLS.length,
    commands: COMMANDS.length,
    builtIns: BUILT_INS.length,
    groups: COMMAND_TYPES.length,
    // The items hold commas, so the last one is set apart as the terms write it: ", and" and ", serta".
    Coming: upperFirst(`${COMING[lang].slice(0, -1).join(", ")}, ${lang === "en" ? "and" : "serta"} ${COMING[lang].at(-1)}`),
    email: CONTACT_EMAIL,
    lastExit: EXIT_CODES[EXIT_CODES.length - 1]!,
    version: CHECKED_RELEASE,
    tlsRunDate: TLS_RUN_DATE,
    pdfShowRunDate: PDF_SHOW_RUN_DATE,
    plainVersion: CHECKED_RELEASE.replace(/^v/, ""),
    license: LICENSE_NAME,
    agents: list(lang, AGENTS),
    platforms: list(lang, PLATFORMS),
    cpus: list(lang, CPUS),
    systems: list(lang, SYSTEMS),
  };
}

function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A sentence of the site with its facts filled in. */
export function say(lang: Locale, text: string, extra: Record<string, string | number> = {}): string {
  return fill(text, { ...facts(lang), ...extra });
}
