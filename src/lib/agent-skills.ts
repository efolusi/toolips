// The Agent Skills index (https://agentskills.io discovery, schema 0.2.0): /.well-known/agent-skills/index.json names
// the one skill of Toolips, the SKILL.md the release installs with `toolips agent skill install`, served beside it with
// its SHA-256 digest. src/lib/cli-fixtures/skill.json is that file of the release the site names and its digest, both
// written by scripts/cli-fixtures.mjs; a test checks the digest against the text.

import skill from "./cli-fixtures/skill.json";

export const SKILL_TEXT: string = skill.text;
export const SKILL_PATH = "/.well-known/agent-skills/toolips/SKILL.md";
export const AGENT_SKILLS_SCHEMA = "https://schemas.agentskills.io/discovery/0.2.0/schema.json";

/** One front matter field of the SKILL.md, as written on its line. */
function frontMatter(field: string): string {
  const head = SKILL_TEXT.split("\n---")[0] ?? "";
  const line = head.split("\n").find((l) => l.startsWith(`${field}: `));
  if (!line) throw new Error(`the skill has no ${field}`);
  return line.slice(field.length + 2).trim();
}

export function agentSkillsIndex() {
  return {
    $schema: AGENT_SKILLS_SCHEMA,
    skills: [
      {
        name: frontMatter("name"),
        type: "skill-md",
        description: frontMatter("description"),
        url: SKILL_PATH,
        digest: `sha256:${skill.sha256}`,
      },
    ],
  };
}
