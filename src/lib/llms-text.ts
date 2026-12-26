// The text of /llms.txt (src/app/llms.txt/route.ts): toolips for an AI tool that reads plain text. What it is, the
// tools of the release the site names by kind, the install lines, every docs page and where to read more. Every line comes from the
// same data the pages render: the home description, the catalog, the install lines of the README.

import { CHANGELOG_URL, LICENSE_URL, README_URL, RELEASES_URL } from "./addresses";
import { CHECKED_RELEASE, CLI_HOLDER, INSTALL_LINE, LICENSE_NAME, SCOOP_LINES } from "./cli";
import { docsPages } from "./docs/docs";
import { AVAILABLE_TOOLS, KINDS, say } from "./facts";
import { dictionaries } from "./i18n";
import { localizedPath } from "./locale-routing";
import { SITE_NAME } from "./metadata";
import { SITE_URL } from "./site-url";

export function llmsText(): string {
  const page = (path: string) => `${SITE_URL}${localizedPath("en", path)}`;
  const kinds = KINDS.map((kind) => ({ kind, tools: kind.tools.filter((tool) => tool.status === "available") })).filter(({ tools }) => tools.length > 0);
  return [
    `# ${SITE_NAME}`,
    "",
    `> ${say("en", dictionaries.en.home.description)}`,
    "",
    `Made and published by ${CLI_HOLDER}. Free software under ${LICENSE_NAME}. Version ${CHECKED_RELEASE.replace(/^v/, "")}.`,
    "",
    "## Install",
    "",
    `macOS and Linux: \`${INSTALL_LINE}\``,
    "",
    `Windows (Scoop): \`${SCOOP_LINES.join(" && ")}\``,
    "",
    `## The ${AVAILABLE_TOOLS.length} tools of ${CHECKED_RELEASE}, by kind`,
    "",
    ...kinds.flatMap(({ kind, tools }) => [`### ${kind.name.en}`, "", ...tools.map((tool) => `- \`toolips ${tool.cmd}\`: ${tool.name.en}`), ""]),
    "## Docs",
    "",
    ...docsPages("en").map((doc) => `- [${doc.title}](${page(`/docs/${doc.slug}`)}): ${doc.description}`),
    "",
    "## Read more",
    "",
    `- [Docs](${page("/docs")}): the guides and a page for every command`,
    `- [All tools](${page("/tools")})`,
    `- [README](${README_URL})`,
    `- [Releases](${RELEASES_URL})`,
    `- [Changelog](${CHANGELOG_URL})`,
    `- [Licence](${LICENSE_URL})`,
    "",
  ].join("\n");
}
