// GET /.well-known/agent-skills/toolips/SKILL.md: the skill the release installs, byte for byte, so its digest in
// index.json holds (src/lib/agent-skills.ts). Built once at build time.

import { SKILL_TEXT } from "~/lib/agent-skills";

export const dynamic = "force-static";

export function GET(): Response {
  return new Response(SKILL_TEXT, { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" } });
}
