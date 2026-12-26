import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CatalogSection } from "~/components/CatalogSection";
import { IconSet } from "~/components/icons/IconSet";
import { EXPERIMENTAL } from "~/lib/cli";
import { AVAILABLE_TOOLS } from "~/lib/facts";
import { dictionaries, LOCALES } from "~/lib/i18n";

// The catalog on Meridian's IntegrationGrid: seven kinds of tool and Media, each a card with its count, its tools as
// list rows with the command under the name and a link to the docs page, Coming soon in words. Counts are literals
// from the 40 tools of v1.1.1, not read from the catalog file.

const GROUPS = {
  en: [
    ["Documents and PDFs", 13],
    ["Images", 9],
    ["Files and checksums", 2],
    ["Data files", 5],
    ["Text", 3],
    ["Network checks", 5],
    ["Security", 3],
    ["Media", 0],
  ],
  id: [
    ["Dokumen dan PDF", 13],
    ["Gambar", 9],
    ["File dan checksum", 2],
    ["File data", 5],
    ["Teks", 3],
    ["Pemeriksaan jaringan", 5],
    ["Keamanan", 3],
    ["Media", 0],
  ],
} as const;

describe.each(LOCALES)("the catalog grid (%s)", (lang) => {
  const html = renderToStaticMarkup(
    <IconSet>
      <CatalogSection lang={lang} />
    </IconSet>,
  );
  const sections = html.split('<section class="ef-integrations__group ').slice(1);

  it("renders the eight groups in order, each with its heading and its count of available tools", () => {
    expect(sections).toHaveLength(8);
    GROUPS[lang].forEach(([name, count], n) => {
      const section = sections[n]!;
      expect(section, name).toContain(`>${name}</h3>`);
      const links = section.match(/<a class="ef-integrations__tile"/g)?.length ?? 0;
      expect(links, name).toBe(count);
      if (count) expect(section, name).toContain(`>${count} ${lang === "en" ? "available" : "tersedia"}<`);
    });
  });

  it("renders all 40 tools as links to their docs pages with the command under the name", () => {
    expect(html.match(/<a class="ef-integrations__tile"/g)).toHaveLength(40);
    for (const tool of AVAILABLE_TOOLS) {
      expect(html, tool.cmd).toContain(`href="/${lang}/docs/${tool.cmd!.split(" ").join("-")}"`);
      expect(html, tool.cmd).toContain(`>${tool.name[lang].replace(/'/g, "&#x27;")}</span><code class="ef-integrations__code">${tool.cmd}</code>`);
    }
  });

  it("marks the 10 experimental tools, and only those", () => {
    const word = dictionaries[lang].catalog.experimental;
    expect(EXPERIMENTAL).toHaveLength(10);
    expect(html.split(`>${word}</span>`).length - 1).toBe(10);
    for (const cmd of EXPERIMENTAL) expect(html, cmd).toMatch(new RegExp(`>${cmd}</code><span class="ef-integrations__note">${word}</span>`));
  });

  it("ends every group with one 'And many more' row in Coming soon, and keeps Word to PDF as Coming soon", () => {
    expect(html.split('data-more=""').length - 1).toBe(8);
    expect(html).toContain(dictionaries[lang].chrome.soon);
    expect(sections[0]).toMatch(/data-state="soon"/);
  });
});
