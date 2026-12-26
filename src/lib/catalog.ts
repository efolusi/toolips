// The catalog of the site (src/lib/catalog.json): every kind of tool toolips has and its tools. Apart from the
// facts of the release, so the catalog's filter, which runs in the browser, carries only the catalog.

import catalog from "./catalog.json";
import type { Locale } from "./locales";

/** One kind of file in the catalog, and its tools. */
export type CatalogTool = {
  id: string;
  status: "available" | "soon";
  cmd?: string;
  more?: boolean;
  name: Record<Locale, string>;
};
export type CatalogKind = { id: string; icon: string; name: Record<Locale, string>; line: Record<Locale, string>; tools: CatalogTool[] };

/** The kinds of tool of the catalog (src/lib/catalog.json), the groups of its grid. */
export const KINDS = catalog.kinds as CatalogKind[];

/** The tools that work today: one per command of the release that is not a built-in or the agent command. */
export const AVAILABLE_TOOLS = KINDS.flatMap((kind) => kind.tools.filter((tool) => tool.status === "available"));
