// The docs home: a search over every docs page, how a command reads, every command group of the release with a link
// to each command's page, the guides and the reference, and where the README is. The global flags and the exit codes
// have pages of their own now (/docs/output-and-json, /docs/error-codes).

import { Button } from "@efolusi/meridian/forms/Button.js";
import { FeatureCard, FeatureGrid } from "@efolusi/meridian/marketing/FeatureCard.js";
import { Hero } from "@efolusi/meridian/marketing/Hero.js";
import { Section, SectionHead } from "@efolusi/meridian/marketing/Section.js";
import type { Metadata } from "next";

import { Art } from "~/components/Art";
import { docsHref } from "~/components/docs/Blocks";
import { DocsSearch } from "~/components/docs/DocsSearch";
import { Page } from "~/components/Page";
import { Run } from "~/components/Run";
import { rich } from "~/components/Text";
import { AGENTS_URL, README_URL } from "~/lib/addresses";
import { COMMAND_TYPES, RUNS } from "~/lib/cli";
import { docsPages, groupName } from "~/lib/docs/docs";
import { commandSlug } from "~/lib/docs/slugs.mjs";
import { groupCommands, say } from "~/lib/facts";
import { dictionaries } from "~/lib/i18n";
import { pageMetadata } from "~/lib/metadata";
import { pageLang, type LangParams } from "~/lib/page-lang";

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  const lang = await pageLang(props);
  return pageMetadata(lang, "/docs", dictionaries[lang].docs);
}

const GRAMMAR = [
  ["toolips", ""],
  ["TYPE", "acc"],
  ["[KIND]", "opt"],
  ["[AREA]", "opt"],
  ["VERB", "acc"],
  ["INPUT", ""],
  ["[flags]", "opt"],
] as const;
const GROUP_ICON = {
  document: "file-text",
  image: "image",
  file: "files",
  archive: "archive",
  data: "table",
  text: "code",
  time: "clock",
  number: "layers",
  video: "video",
  audio: "play",
  network: "globe",
  web: "book-open",
  security: "key-round",
  agent: "bot",
  snippet: "play",
  config: "terminal",
  engine: "download",
} as const;
const TONES = ["cocoa", "copper", "sand", "olive"] as const;

export default async function DocsPage(props: LangParams) {
  const lang = await pageLang(props);
  const d = dictionaries[lang];
  const t = d.docs;
  const p = d.docsPages;
  const pages = docsPages(lang);
  const items = pages.map((page) => ({ href: docsHref(lang, page.slug), title: page.title, group: groupName(lang, page.group), description: page.description }));
  const firstSteps = pages.filter((page) => page.group === "start" || page.group === "guides" || page.group === "reference");
  return (
    <Page lang={lang} path="/docs">
      <Section tone="band-strong" className="hero-band page-band docs-hero">
        <Hero
          align="start"
          title={t.h1}
          sub={rich(lang, t.lead)}
          visual={
            <div className="hero-pic">
              <Art name="docs" lang={lang} />
            </div>
          }
          proof={<DocsSearch items={items} labels={p.search} />}
        />
      </Section>

      <Section>
        <SectionHead title={t.grammarH} lede={t.grammarNote} />
        <p className="grammar">
          <span className="sr-only">{GRAMMAR.map(([part]) => part).join(" ")}</span>
          {GRAMMAR.map(([part, kind]) => (
            <span key={part} className={kind || undefined} aria-hidden="true">
              {part}
            </span>
          ))}
        </p>
        <Run lines={RUNS.pages} size="display" />
      </Section>

      <Section tone="band" id="groups">
        <SectionHead title={t.groupsH} />
        <FeatureGrid>
          {COMMAND_TYPES.map((type, k) => (
            <FeatureCard key={type} id={type} icon={GROUP_ICON[type]} title={<code>{type}</code>} body={t.groups[type]} as="h3" tone={k < TONES.length ? TONES[k] : undefined}>
              <ul className="cmd-list">
                {groupCommands(type).map((sub) => (
                  <li key={sub}>
                    <a href={docsHref(lang, commandSlug(`${type} ${sub}`))}>
                      toolips {type} {sub}
                    </a>
                  </li>
                ))}
              </ul>
            </FeatureCard>
          ))}
        </FeatureGrid>
      </Section>

      <Section id="pages">
        <SectionHead title={p.allH} />
        <div className="docs-index">
          {(["start", "guides", "reference"] as const).map((group) => (
            <div key={group}>
              <h3>{groupName(lang, group)}</h3>
              <ul>
                {firstSteps
                  .filter((page) => page.group === group)
                  .map((page) => (
                    <li key={page.slug}>
                      <a href={docsHref(lang, page.slug)}>{page.title}</a>
                      <span className="t-small">{page.description}</span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
          <div>
            <h3>{groupName(lang, "builtin")}</h3>
            <ul>
              {pages
                .filter((page) => page.group === "builtin")
                .map((page) => (
                  <li key={page.slug}>
                    <a href={docsHref(lang, page.slug)}>{page.title}</a>
                    <span className="t-small">{page.description}</span>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section tone="band-dark">
        <SectionHead title={t.readmeH} lede={say(lang, t.readmeBody)} />
        <div className="close-actions">
          <Button href={README_URL} shape="pill" size="lg" iconLeft="book-open">
            {t.readmeLink}
          </Button>
          <Button href={AGENTS_URL} shape="pill" size="lg" variant="secondary" iconLeft="bot">
            {t.agentsLink}
          </Button>
        </div>
      </Section>
    </Page>
  );
}
