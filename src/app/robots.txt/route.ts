// GET /robots.txt: who may crawl the site and how its pages may be used (src/lib/robots-text.ts), built once at build
// time. A cache may keep it but asks again on every use, the rule of the sitemap and llms.txt.

import { robotsText } from "~/lib/robots-text";
import { SITE_URL } from "~/lib/site-url";

export const dynamic = "force-static";

export function GET(): Response {
  return new Response(robotsText(SITE_URL), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" } });
}
