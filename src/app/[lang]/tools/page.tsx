// The tools page: the catalog by kind of file, then every command of the release from `toolips schema`.

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@efolusi/meridian/data/Table.js";
import { Button } from "@efolusi/meridian/forms/Button.js";
import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { Hero } from "@efolusi/meridian/marketing/Hero.js";
import { Section, SectionHead } from "@efolusi/meridian/marketing/Section.js";
import type { Metadata } from "next";

import { icon } from "~/components/icons/names";
import { Art } from "~/components/Art";
import { CatalogSection } from "~/components/CatalogSection";
import { InView } from "~/components/InView";
import { Page } from "~/components/Page";
import { rich } from "~/components/Text";
import { BUILT_INS, COMMANDS } from "~/lib/cli";
import { AVAILABLE_TOOLS, say } from "~/lib/facts";
import { dictionaries, type Dictionary } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { pageMetadata } from "~/lib/metadata";
import { pageLang, type LangParams } from "~/lib/page-lang";

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  const lang = await pageLang(props);
  return pageMetadata(lang, "/tools", dictionaries[lang].tools);
}

/** What each command that uses the network reaches (README of the release, "Your files stay on your machine"). A
    command that is not here never connects; src/__tests__/pages.test.tsx holds the list to the release's commands. */
const REACH: Record<string, keyof Dictionary["tools"]["reach"]> = {
  "network tls check": "host",
  "network http show": "redirects",
  "network dns show": "resolver",
  "network dns check": "nameservers",
  "network domain check": "resolver",
  "network email check": "resolver",
  "network email test": "host",
  "network domain list": "ctlog",
  "network ip list": "local",
  "network port list": "host",
  "network route show": "host",
  "web page read": "host",
  "web page extract": "host",
  "web page check": "host",
  "web site list": "host",
};

/** What a command does, in the page's language: `toolips schema` says it in English; the Indonesian page takes the
    catalog's Indonesian name of the same command. */
function whatItDoes(lang: "en" | "id", path: string, short: string, agentShort: string): string {
  if (lang === "en") return short;
  if (path === "agent skill install") return agentShort;
  return AVAILABLE_TOOLS.find((tool) => tool.cmd === path)?.name.id ?? short;
}

export default async function ToolsPage(props: LangParams) {
  const lang = await pageLang(props);
  const d = dictionaries[lang];
  const t = d.tools;
  const rows = COMMANDS.filter((c) => !(BUILT_INS as readonly string[]).includes(c.path));
  return (
    <Page lang={lang} path="/tools">
      <Section tone="band-strong" className="hero-band page-band">
        <Hero
          align="start"
          title={t.h1}
          sub={say(lang, t.lead)}
          visual={
            <InView className="hero-pic" threshold={0.2}>
              <Art name="batch" lang={lang} />
            </InView>
          }
          actions={
            <>
              <Button href={localizedPath(lang, "/download")} shape="pill" size="lg" iconLeft="download">
                {d.chrome.nav.download}
              </Button>
              <Button href={localizedPath(lang, "/docs")} shape="pill" size="lg" variant="secondary" iconLeft="book-open">
                {d.chrome.readDocs}
              </Button>
            </>
          }
        />
      </Section>

      <Section id="catalog">
        <SectionHead title={t.kindsH} lede={say(lang, d.home.catLead)} />
        <CatalogSection id="tools" lang={lang} />
      </Section>

      <Section tone="band" id="every">
        <SectionHead title={say(lang, t.everyH)} lede={rich(lang, t.everyLead)} />
        <div className="mx mx-rows every">
          <Table label={say(lang, t.everyH)} aria-label={say(lang, t.everyH)} className="stack-table">
            <TableHeader>
              <TableRow>
                {t.cols.map((col) => (
                  <TableHead key={col} scope="col">
                    {col}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => (
                <TableRow key={c.path}>
                  <TableHead scope="row" className="nw">
                    <code>toolips {c.path}</code>
                  </TableHead>
                  <TableCell data-h={t.cols[1]}>{whatItDoes(lang, c.path, c.short, say(lang, t.agentShort))}</TableCell>
                  <TableCell data-h={t.cols[2]}>
                    {c.tier === "change" ? (
                      <>
                        <Icon name="circle-check" size={16} className="mx-ok" />
                        {t.yes}
                      </>
                    ) : c.tier === "person" ? (
                      <>
                        <Icon name={icon("user-round")} size={16} />
                        {t.person}
                      </>
                    ) : (
                      t.no
                    )}
                  </TableCell>
                  <TableCell data-h={t.cols[3]}>
                    {c.results ? (
                      <>
                        <Icon name="circle-check" size={16} className="mx-ok" />
                        {t.yes}
                      </>
                    ) : (
                      <span className="t-small">-</span>
                    )}
                  </TableCell>
                  <TableCell data-h={t.cols[4]}>
                    {REACH[c.path] ? (
                      <>
                        <Icon name="globe" size={16} />
                        {t.reach[REACH[c.path]!]}
                      </>
                    ) : (
                      <>
                        <Icon name="lock" size={16} />
                        {t.none}
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Section>
    </Page>
  );
}
