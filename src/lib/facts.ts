// The lists the landing page states about the command line, in one place for
// both languages.
//
// A sentence that names platforms, picture formats, AI agents or the commands
// that stay offline takes the list from here (src/lib/i18n.ts builds the text
// with `list`), so the two languages cannot name different ones.
// src/lib/__tests__/claims.test.ts checks each list against the release the page
// names: the README and `--help` of that release, and install.sh at its commit
// (src/lib/cli-fixtures).

/** The systems the install line installs on (install.sh: `linux | darwin`). */
export const PLATFORMS = ["macOS", "Linux"] as const;

/** The processors it installs for (install.sh: `amd64`, `arm64`). */
export const CPUS = ["Intel", "ARM"] as const;

/** What the image commands read and write (README: "Read ...; write ..."). */
export const IMAGE_IN = ["JPG", "PNG", "GIF", "WebP", "BMP", "TIFF"] as const;
export const IMAGE_OUT = ["JPG", "PNG", "GIF"] as const;

/** The agents `toolips agent skill install` teaches (README, Commands table). */
export const AGENTS = ["Claude Code", "Codex", "Cursor", "Gemini CLI"] as const;

/**
 * The command types that work on local files only and never use the network
 * (`toolips --help`). The page names only these three: the others are not part
 * of what the page features.
 */
export const LOCAL_TYPES = ["document", "image", "file"] as const;

/**
 * A list as a sentence writes it: "a, b and c" in English, "a, b, dan c" in
 * Indonesian (EYD V puts a comma before `dan` in a list of three or more).
 */
export function list(lang: "en" | "id", items: readonly string[]): string {
  if (items.length < 2) return items.join("");
  const head = items.slice(0, -1).join(", ");
  const last = items[items.length - 1];
  if (lang === "en") return `${head} and ${last}`;
  return items.length === 2 ? `${head} dan ${last}` : `${head}, dan ${last}`;
}

/** Each item as inline code, for the command types. */
export function code(items: readonly string[]): string[] {
  return items.map((item) => `\`${item}\``);
}
