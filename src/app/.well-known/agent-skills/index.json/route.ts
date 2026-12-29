// GET /.well-known/agent-skills/index.json: the skill an AI agent can load to use Toolips (src/lib/agent-skills.ts),
// built once at build time.

import { agentSkillsIndex } from "~/lib/agent-skills";

export const dynamic = "force-static";

export function GET(): Response {
  return new Response(`${JSON.stringify(agentSkillsIndex(), null, 2)}\n`, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" } });
}
