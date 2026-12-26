// The address of every docs page under /<lang>/docs/, one list for the routes, the build checks and the middleware.
//
// Plain JavaScript, because next.config.mjs and scripts/ read it before TypeScript runs. The guides are written by
// hand (src/lib/docs/guides.ts); the reference pages come from the command line (src/lib/docs/reference.json).

import reference from "./reference.json" with { type: "json" };

/** The guides, in the order the side list shows them. */
export const GUIDE_SLUGS = /** @type {const} */ (["install", "first-use", "images", "pdf", "files-and-hashes", "network-checks", "agent-skill", "troubleshooting"]);

/** The two reference pages that are not a command. */
export const REFERENCE_SLUGS = /** @type {const} */ (["output-and-json", "error-codes"]);

/** The page of a command: its words joined by hyphens, `document pdf merge` is `document-pdf-merge`. */
export function commandSlug(path) {
  return path.split(" ").join("-");
}

/** Every docs page, without the docs home. */
export function docsSlugs() {
  return [...GUIDE_SLUGS, ...REFERENCE_SLUGS, ...reference.commands.map((c) => commandSlug(c.path))];
}
