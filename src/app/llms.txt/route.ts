// GET /llms.txt: toolips in plain text for AI tools (src/lib/llms-text.ts), built once at build time. A cache may keep
// it but asks again on every use, the rule of the sitemap and robots.txt, so it never outlives the next deploy.

import { llmsText } from "~/lib/llms-text";

export const dynamic = "force-static";

export function GET(): Response {
  return new Response(llmsText(), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" } });
}
