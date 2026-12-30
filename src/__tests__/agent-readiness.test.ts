import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";

import { GET as skillIndex } from "~/app/.well-known/agent-skills/index.json/route";
import { GET as skillFile } from "~/app/.well-known/agent-skills/toolips/SKILL.md/route";
import { GET as llmsFull } from "~/app/llms-full.txt/route";
import { GET as llms } from "~/app/llms.txt/route";
import { GET as robots } from "~/app/robots.txt/route";
import { CHECKED_RELEASE } from "~/lib/cli";
import skill from "~/lib/cli-fixtures/skill.json";
import { docsPages, NETWORK_RUNS, REFERENCE } from "~/lib/docs/docs";
import { AI_CRAWLERS, CONTENT_SIGNAL, robotsText } from "~/lib/robots-text";

// What an AI agent reads from the site, checked as answers to HTTP requests, the way the agent readiness standard of
// the Efolusi sites words each check with curl: robots.txt with the AI crawlers named and one Content-Signal line,
// llms-full.txt, and the Agent Skills index that points at the skill the release installs.

const BASE = "https://toolips.efolusi.com";
const REVALIDATE = "public, max-age=0, must-revalidate";

describe("GET /robots.txt", () => {
  it("is plain text a cache asks again for on every use", () => {
    const res = robots();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe(REVALIDATE);
  });

  it("names the 16 AI crawlers and *, each allowed, each with the same Content-Signal line", async () => {
    const text = await robots().text();
    const agents = [...text.matchAll(/^User-agent: (.+)$/gm)].map((m) => m[1]);
    expect(agents).toEqual([...AI_CRAWLERS, "*"]);
    expect(agents.length).toBeGreaterThanOrEqual(17);
    expect(CONTENT_SIGNAL).toBe("search=yes, ai-input=yes, ai-train=yes");
    for (const group of text.split("\n\n").filter((g) => g.startsWith("User-agent:"))) {
      expect(group, group).toContain("\nAllow: /\n");
      expect(group.match(/^Content-Signal: .+$/gm), group).toEqual([`Content-Signal: ${CONTENT_SIGNAL}`]);
    }
    expect(text).toContain(`Sitemap: ${BASE}/sitemap.xml`);
  });

  it("closes everything on a dev host, with no signal and no sitemap", () => {
    expect(robotsText("https://dev.toolips.efolusi.com")).toBe("User-agent: *\nDisallow: /\n");
  });
});

describe("GET /llms-full.txt", () => {
  it("is plain text a cache asks again for on every use", () => {
    const res = llmsFull();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe(REVALIDATE);
  });

  it("starts with llms.txt, then holds every English docs page with its address", async () => {
    const [full, short] = await Promise.all([llmsFull().text(), llms().text()]);
    expect(full.startsWith(short.trimEnd())).toBe(true);
    for (const page of docsPages("en")) {
      expect(full).toContain(`## ${page.title}\n`);
      expect(full).toContain(`Page: ${BASE}/en/docs/${page.slug}\n`);
    }
  });

  it("gives each command its usage, every flag and its real run", async () => {
    const full = await llmsFull().text();
    for (const command of REFERENCE.commands) {
      expect(full, command.path).toContain(command.use);
      for (const flag of command.flags) expect(full, `${command.path} --${flag.name}`).toContain(`- \`--${flag.name}\``);
      // A command with a dated run gives that run, as its page does; every other command the reference's run.
      const example = NETWORK_RUNS[command.path] ?? REFERENCE.examples[command.path]!;
      expect(full, command.path).toContain(`\`\`\`sh\n${example.command}\n\`\`\``);
      if (example.output !== null) expect(full, command.path).toContain(example.output);
    }
  });

  it("links only to whole addresses", async () => {
    const full = await llmsFull().text();
    for (const [, target] of full.matchAll(/\]\(([^)]+)\)/g)) expect(target).toMatch(/^https:\/\//);
  });
});

describe("GET /.well-known/agent-skills/index.json", () => {
  it("is JSON a cache asks again for on every use", () => {
    const res = skillIndex();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe(REVALIDATE);
  });

  it("names the one skill of the release, with the description of its SKILL.md and its digest", async () => {
    const index = await skillIndex().json();
    expect(index.$schema).toBe("https://schemas.agentskills.io/discovery/0.2.0/schema.json");
    expect(index.skills).toHaveLength(1);
    const [entry] = index.skills;
    expect(entry.name).toBe("toolips");
    expect(entry.type).toBe("skill-md");
    expect(entry.url).toBe("/.well-known/agent-skills/toolips/SKILL.md");
    expect(skill.text).toContain(`\ndescription: ${entry.description}\n`);
    const served = Buffer.from(await skillFile().arrayBuffer());
    expect(entry.digest).toBe(`sha256:${createHash("sha256").update(served).digest("hex")}`);
  });

  it("serves the skill of the release the site names, as Markdown", async () => {
    const res = skillFile();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(await res.text()).toBe(skill.text);
    expect(skill.version).toBe(CHECKED_RELEASE);
    expect(skill.sha256).toBe(createHash("sha256").update(skill.text, "utf8").digest("hex"));
  });
});
