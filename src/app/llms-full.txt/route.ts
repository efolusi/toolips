// GET /llms-full.txt: /llms.txt and every English docs page in full, for AI tools (src/lib/llms-full-text.ts), built
// once at build time. A cache may keep it but asks again on every use, the rule of llms.txt.

import { llmsFullText } from "~/lib/llms-full-text";

export const dynamic = "force-static";

export function GET(): Response {
  return new Response(llmsFullText(), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" } });
}
