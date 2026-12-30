// The catalog of the site (src/lib/catalog.json): every kind of file toolips works on and its tools. Apart from the
// facts of the release, so the catalog's filter, which runs in the browser, carries only the catalog.

import catalog from "./catalog.json";
import type { Locale } from "./locales";

/** One kind of file in the catalog, and its tools. */
export type CatalogTool = {
  id: string;
  status: "available" | "soon";
  /** The release the tool came in, or `scope` for a kind of file not built yet. */
  source: string;
  cmd?: string;
  more?: boolean;
  name: Record<Locale, string>;
};
export type CatalogKind = { id: string; icon: string; name: Record<Locale, string>; line: Record<Locale, string>; tools: CatalogTool[] };

/** The kinds of file of the catalog (src/lib/catalog.json). */
export const KINDS = catalog.kinds as CatalogKind[];

/** The tools that work today: one per command of the release that is not a built-in or the agent command. */
export const AVAILABLE_TOOLS = KINDS.flatMap((kind) => kind.tools.filter((tool) => tool.status === "available"));

/**
 * The release a command came in: its tool's `source` in the catalog. A note that says when a command is new reads
 * it here, not from the release the site was checked against, which can be a later patch.
 */
export function addedIn(cmd: string): string {
  const tool = AVAILABLE_TOOLS.find((t) => t.cmd === cmd);
  if (!tool) throw new Error(`the catalog has no available tool for ${cmd}`);
  return tool.source;
}
