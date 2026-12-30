// The text of /llms-full.txt (src/app/llms-full.txt/route.ts): /llms.txt, then every English docs page in full as
// Markdown, so an AI tool reads the whole docs in one request. The guides come from their blocks (guides.ts), each
// command page from the reference the generator made at the tag (reference.json) and the dated network runs
// (network-runs.json), the error codes from the same
// file. Nothing is written here that the pages do not say.

import { docsPages, codesOfExit, flagUsage, NETWORK_RUNS, REFERENCE, type Command } from "./docs/docs";
import { GUIDES, type Block, type GuideSlug } from "./docs/guides";
import { EXIT_CODES, say } from "./facts";
import { dictionaries } from "./i18n";
import { llmsText } from "./llms-text";
import { localizedPath } from "./locale-routing";
import { SITE_URL } from "./site-url";

const docsUrl = (slug: string) => `${SITE_URL}${localizedPath("en", `/docs/${slug}`)}`;

/** A sentence of a guide, its links to other docs pages made absolute. */
function prose(text: string): string {
  return text.replace(/\]\(([^)]+)\)/g, (_m, target: string) => `](${/^https?:/.test(target) ? target : docsUrl(target)})`);
}

function block(b: Block): string[] {
  if ("p" in b) return [prose(b.p), ""];
  if ("cmd" in b) return ["```sh", b.cmd, "```", ""];
  if ("out" in b) return ["```text", b.out, "```", ""];
  return [...b.list.map((item) => `- ${prose(item)}`), ""];
}

function commandPage(command: Command): string[] {
  const example = REFERENCE.examples[command.path];
  const dated = example && example.output === null && !example.engine ? NETWORK_RUNS[command.path] : undefined;
  const flags = command.flags.map((f) => `- \`--${f.name}\` (${f.type}${f.default ? `, default ${f.default}` : ""}): ${flagUsage("en", f)}`);
  return [
    command.short,
    "",
    "```text",
    command.use,
    "```",
    "",
    ...(flags.length ? ["Flags:", "", ...flags, ""] : []),
    ...(dated
      ? [say("en", dictionaries.en.docsPages.cmd.runDated, { tag: dated.tag, date: dated.date }), "", "```sh", dated.command, "```", "", "```text", dated.output, "```", ""]
      : example
      ? example.output === null
        ? [example.engine ? say("en", dictionaries.en.docsPages.cmd.runEngine, { engine: command.needs! }) : "This command reaches the network, so the docs show the command only:", "", "```sh", example.command, "```", ""]
        : [`A real run of ${REFERENCE.tag}:`, "", "```sh", example.command, "```", "", "```text", example.output, "```", ""]
      : []),
  ];
}

export function llmsFullText(): string {
  const exits = dictionaries.en.docs.exits;
  const pages = docsPages("en").flatMap((page) => {
    const head = [`## ${page.title}`, "", `Page: ${docsUrl(page.slug)}`, "", page.description, ""];
    if (page.kind === "guide") {
      const guide = GUIDES[page.slug as GuideSlug].en;
      return [...head, guide.lead, "", ...guide.sections.flatMap((s) => [`### ${s.h}`, "", ...s.blocks.flatMap(block)])];
    }
    if (page.kind === "errors") return [...head, ...EXIT_CODES.map((exit) => `- Exit ${exit} (${exits[exit]}): ${codesOfExit(exit).join(", ") || "no error code"}`), ""];
    if (page.kind === "command") return [...head, ...commandPage(page.command!)];
    return head;
  });
  return [llmsText().trimEnd(), "", "# The docs in full", "", ...pages].join("\n");
}
