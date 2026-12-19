// Where the site lives. Canonical URLs, robots, the sitemap and the social cards
// are built from this one address (src/lib/addresses.ts holds the host itself).

import { SITE_ADDRESS } from "~/lib/addresses";

/** Public origin of this site. A build can point it elsewhere for a preview. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || SITE_ADDRESS;
