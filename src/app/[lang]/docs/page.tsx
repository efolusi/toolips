// The docs page: how a command reads, every command group of the release, the global flags, the exit codes, and
// where the whole reference is.

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@efolusi/meridian/data/Table.js";
import { Button } from "@efolusi/meridian/forms/Button.js";
import { FeatureCard, FeatureGrid } from "@efolusi/meridian/marketing/FeatureCard.js";
import { Hero } from "@efolusi/meridian/marketing/Hero.js";
import { Section, SectionHead } from "@efolusi/meridian/marketing/Section.js";
import type { Metadata } from "next";

import { Art } from "~/components/Art";
import { Page } from "~/components/Page";
import { Run } from "~/components/Run";
import { rich } from "~/components/Text";
import { AGENTS_URL, README_URL } from "~/lib/addresses";
import { COMMAND_TYPES, EXIT_ERROR_CODES, RUNS } from "~/lib/cli";
import { EXIT_CODES, groupCommands, say } from "~/lib/facts";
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
const GROUP_ICON = { document: "file-text", image: "image", file: "files", network: "globe", security: "key-round", agent: "bot" } as const;
const TONES = ["cocoa", "copper", "sand", "olive"] as const;

export default async function DocsPage(props: LangParams) {
  const lang = await pageLang(props);
  const d = dictionaries[lang];
  const t = d.docs;
  return (
    <Page lang={lang} path="/docs">
      <Section tone="band-strong" className="hero-band page-band">
        <Hero
          align="start"
          title={t.h1}
          sub={rich(lang, t.lead)}
          visual={
            <div className="hero-pic">
              <Art name="docs" lang={lang} />
            </div>
          }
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
                    toolips {type} {sub}
                  </li>
                ))}
              </ul>
            </FeatureCard>
          ))}
        </FeatureGrid>
      </Section>

      <Section>
        <div className="faq-split">
          <div>
            <SectionHead title={t.flagsH} />
            <div className="mx">
              <Table label={t.flagsH} aria-label={t.flagsH} className="stack-table">
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">{t.flagCol}</TableHead>
                    <TableHead scope="col">{t.meaningCol}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {t.flags.map((flag) => (
                    <TableRow key={flag.flag}>
                      <TableHead scope="row" className="nw">
                        <code>{flag.flag}</code>
                      </TableHead>
                      <TableCell>{flag.text}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
          <div id="exit">
            <SectionHead title={t.exitH} />
            <div className="mx">
              <Table label={t.exitH} aria-label={t.exitH} className="stack-table">
                <TableHeader>
                  <TableRow>
                    {t.exitCols.map((col) => (
                      <TableHead key={col} scope="col">
                        {col}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {EXIT_CODES.map((code) => (
                    <TableRow key={code}>
                      <TableHead scope="row">
                        <code>{code}</code>
                      </TableHead>
                      <TableCell data-h={t.exitCols[1]}>{t.exits[code]}</TableCell>
                      <TableCell data-h={t.exitCols[2]}>
                        {EXIT_ERROR_CODES[code]!.length ? (
                          EXIT_ERROR_CODES[code]!.map((name, i) => (
                            <span key={name}>
                              {i ? " " : ""}
                              <code>{name}</code>
                            </span>
                          ))
                        ) : (
                          <span className="t-small">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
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
