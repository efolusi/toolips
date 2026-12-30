// One docs page per slug, in both languages: a guide (src/lib/docs/guides.ts), output and JSON, the error codes, or a
// command of the release the reference was made from (src/lib/docs/reference.json). Every page is built at build time.

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@efolusi/meridian/data/Table.js";
import { Badge } from "@efolusi/meridian/display/Badge.js";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Blocks, CommandBlock, OutputBlock, Prose } from "~/components/docs/Blocks";
import { DocsShell, type Heading } from "~/components/docs/DocsShell";
import { rich } from "~/components/Text";
import samples from "~/lib/cli-fixtures/samples.json";
import { codesOfExit, commandShort, docsPage, flagUsage, NETWORK_RUNS, REFERENCE, type Command, type DocsPage, type Flag } from "~/lib/docs/docs";
import { GUIDES, type GuideSlug } from "~/lib/docs/guides";
import { docsSlugs } from "~/lib/docs/slugs.mjs";
import { addedIn } from "~/lib/catalog";
import { EXPERIMENTAL, EXPERIMENTAL_FLAGS } from "~/lib/cli";
import { EXIT_CODES, say } from "~/lib/facts";
import { dictionaries, isLocale, type Locale } from "~/lib/i18n";
import { pageMetadata } from "~/lib/metadata";

type Params = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return docsSlugs().map((slug) => ({ slug }));
}

async function resolve({ params }: Params) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const found = docsPage(lang, slug);
  if (!found) notFound();
  return { lang, ...found };
}

export async function generateMetadata(props: Params): Promise<Metadata> {
  const { lang, page } = await resolve(props);
  return pageMetadata(lang, `/docs/${page.slug}`, { title: `${page.title} · Toolips`, description: page.description });
}

export default async function DocsSlugPage(props: Params) {
  const { lang, page, previous, next } = await resolve(props);
  const { lead, headings, body } = article(lang, page);
  return (
    <DocsShell lang={lang} page={page} previous={previous} next={next} lead={lead} headings={headings}>
      {body}
    </DocsShell>
  );
}

function article(lang: Locale, page: DocsPage): { lead: React.ReactNode; headings: Heading[]; body: React.ReactNode } {
  if (page.kind === "guide") return guideArticle(lang, page.slug as GuideSlug);
  if (page.kind === "output") return outputArticle(lang);
  if (page.kind === "errors") return errorsArticle(lang);
  return commandArticle(lang, page.command!);
}

function guideArticle(lang: Locale, slug: GuideSlug) {
  const g = GUIDES[slug][lang];
  return {
    lead: <Prose lang={lang} text={g.lead} />,
    headings: g.sections.map((s) => ({ id: s.id, text: s.h })),
    body: g.sections.map((s) => (
      <section key={s.id} aria-labelledby={s.id}>
        <h2 id={s.id}>{s.h}</h2>
        <Blocks lang={lang} blocks={s.blocks} idPrefix={s.id} />
      </section>
    )),
  };
}

/** A table of flags: the global ones on output and JSON, a command's own on its page. */
function FlagTable({ lang, path, flags, label }: { lang: Locale; path: string; flags: readonly Flag[]; label: string }) {
  const t = dictionaries[lang].docsPages.cmd;
  const cols = dictionaries[lang].docsPages.cmd.flagCols;
  // Each type's form in plain words, for a reader new to flags (bool, string, int, duration).
  const typeForms = dictionaries[lang].docsPages.cmd.types as Record<string, string>;
  return (
    <div className="mx docs-table" tabIndex={0} role="region" aria-label={label}>
      <Table aria-label={label} className="stack-table">
        <TableHeader>
          <TableRow>
            {cols.map((col) => (
              <TableHead key={col} scope="col">
                {col}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {flags.map((flag) => (
            <TableRow key={flag.name}>
              <TableHead scope="row" className="nw">
                <code>
                  {flag.shorthand ? `-${flag.shorthand}, ` : ""}--{flag.name}
                </code>
                {EXPERIMENTAL_FLAGS.includes(`${path} --${flag.name}`) ? (
                  <>
                    {" "}
                    <Badge variant="warning">{t.experimental}</Badge>
                  </>
                ) : null}
              </TableHead>
              <TableCell data-h={cols[1]}>
                <code className="nw">{flag.type}</code>
                {typeForms[flag.type] ? <span className="docs-type t-small">{typeForms[flag.type]}</span> : null}
              </TableCell>
              <TableCell data-h={cols[2]}>{flag.default && flag.default !== "false" ? <code>{flag.default}</code> : <span className="t-small">-</span>}</TableCell>
              <TableCell data-h={cols[3]}>{flagUsage(lang, flag)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** The runs of samples.json the config set page shows: a key set twice, set back to its default, and a key it does not have. */
const SETTINGS_RUNS = ["configSet", "configSetAgain", "configSetDefault", "configSetUnknown"] as const;

function commandArticle(lang: Locale, command: Command) {
  const t = dictionaries[lang].docsPages.cmd;
  const tier = (t.tiers as Record<string, string>)[command.tier];
  const example = REFERENCE.examples[command.path]!;
  const dated = example.output === null && !example.engine ? NETWORK_RUNS[command.path] : undefined;
  const headings: Heading[] = [
    { id: "usage", text: t.usageH },
    { id: "run", text: t.runH },
    ...(command.path === "config set" ? [{ id: "settings", text: t.settingsH }] : []),
    ...(tier ? [{ id: "changes", text: t.tierH }] : []),
    { id: "flags", text: t.flagsH },
    { id: "output", text: t.outputH },
    { id: "errors", text: t.errorsH },
  ];
  return {
    lead: <>{commandShort(lang, command)}.</>,
    headings,
    body: (
      <>
        {EXPERIMENTAL.includes(command.path) ? (
          <p className="docs-exp">
            <Badge variant="warning" size="page">
              {t.experimental}
            </Badge>{" "}
            {say(lang, t.experimentalLine, { since: addedIn(command.path) })}
          </p>
        ) : null}
        <section aria-labelledby="usage">
          <h2 id="usage">{t.usageH}</h2>
          <OutputBlock lang={lang} text={command.use} />
        </section>
        <section aria-labelledby="run">
          <h2 id="run">{t.runH}</h2>
          {dated ? (
            <>
              <p>{say(lang, t.runDated, { tag: dated.tag, date: dated.date })}</p>
              <CommandBlock lang={lang} command={dated.command} id="run-cmd" />
              <OutputBlock lang={lang} text={dated.output} />
            </>
          ) : example.output === null ? (
            <>
              <p>{example.engine ? rich(lang, t.runEngine, { engine: command.needs! }) : t.runNetwork}</p>
              <CommandBlock lang={lang} command={example.command} id="run-cmd" />
            </>
          ) : (
            <>
              <p>{say(lang, t.runText, { tag: REFERENCE.tag })}</p>
              <CommandBlock lang={lang} command={example.command} id="run-cmd" />
              <OutputBlock lang={lang} text={example.output} />
              {/<[^>]+>/.test(example.output) ? <p className="t-small">{t.runMasked}</p> : null}
            </>
          )}
        </section>
        {command.path === "config set" ? (
          <section aria-labelledby="settings">
            <h2 id="settings">{t.settingsH}</h2>
            <p>
              <Prose lang={lang} text={t.settings} />
            </p>
            {SETTINGS_RUNS.map((id) => (
              <div key={id}>
                <CommandBlock lang={lang} command={samples[id].command} id={`${id}-cmd`} />
                <OutputBlock lang={lang} text={samples[id].output} />
              </div>
            ))}
          </section>
        ) : null}
        {tier ? (
          <section aria-labelledby="changes">
            <h2 id="changes">{t.tierH}</h2>
            <p>
              <Prose lang={lang} text={tier} />
            </p>
          </section>
        ) : null}
        <section aria-labelledby="flags">
          <h2 id="flags">{t.flagsH}</h2>
          {command.flags.length ? <FlagTable lang={lang} path={command.path} flags={command.flags} label={`${t.flagsH}: toolips ${command.path}`} /> : <p>{t.noFlags}</p>}
        </section>
        <section aria-labelledby="output">
          <h2 id="output">{t.outputH}</h2>
          <p>
            <Prose lang={lang} text={t.outputText} />
          </p>
          {command.results ? (
            <p>
              <Prose lang={lang} text={t.results} />
            </p>
          ) : null}
        </section>
        <section aria-labelledby="errors">
          <h2 id="errors">{t.errorsH}</h2>
          <p>
            <Prose lang={lang} text={t.errorsText} />
          </p>
        </section>
      </>
    ),
  };
}

/** The failure the output page shows: a real run of the release the site names (src/lib/cli-fixtures/samples.json). */
const FAIL_COMMAND = samples.stripJson.command;
const FAIL_OUTPUT = samples.stripJson.output;

function outputArticle(lang: Locale) {
  const t = dictionaries[lang].docsPages.output;
  const headings: Heading[] = [
    { id: "modes", text: t.modesH },
    { id: "fields", text: t.fieldsH },
    { id: "failure", text: t.failH },
    { id: "results", text: t.resultsH },
    { id: "global-flags", text: t.globalH },
  ];
  const list = (items: readonly string[]) => (
    <ul className="docs-list">
      {items.map((item) => (
        <li key={item}>
          <Prose lang={lang} text={item} />
        </li>
      ))}
    </ul>
  );
  return {
    lead: <Prose lang={lang} text={t.lead} />,
    headings,
    body: (
      <>
        <section aria-labelledby="modes">
          <h2 id="modes">{t.modesH}</h2>
          {list(t.modes)}
        </section>
        <section aria-labelledby="fields">
          <h2 id="fields">{t.fieldsH}</h2>
          {list(t.fields)}
        </section>
        <section aria-labelledby="failure">
          <h2 id="failure">{t.failH}</h2>
          <p>
            <Prose lang={lang} text={t.failText} />
          </p>
          <CommandBlock lang={lang} command={FAIL_COMMAND} id="failure-cmd" />
          <OutputBlock lang={lang} text={FAIL_OUTPUT} />
        </section>
        <section aria-labelledby="results">
          <h2 id="results">{t.resultsH}</h2>
          <p>
            <Prose lang={lang} text={t.resultsText} />
          </p>
        </section>
        <section aria-labelledby="global-flags">
          <h2 id="global-flags">{t.globalH}</h2>
          <p>{t.globalText}</p>
          <FlagTable lang={lang} path="toolips" flags={REFERENCE.global_flags} label={t.globalH} />
        </section>
      </>
    ),
  };
}

function errorsArticle(lang: Locale) {
  const d = dictionaries[lang];
  const t = d.docsPages.errors;
  const cols = d.docs.exitCols;
  return {
    lead: <Prose lang={lang} text={t.lead} />,
    headings: [{ id: "codes", text: t.tableH }],
    body: (
      <section aria-labelledby="codes">
        <h2 id="codes">{t.tableH}</h2>
        <div className="mx docs-table" tabIndex={0} role="region" aria-label={t.tableH}>
          <Table aria-label={t.tableH} className="stack-table">
            <TableHeader>
              <TableRow>
                {cols.map((col) => (
                  <TableHead key={col} scope="col">
                    {col}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {EXIT_CODES.map((exit) => (
                <TableRow key={exit}>
                  <TableHead scope="row">
                    <code>{exit}</code>
                  </TableHead>
                  <TableCell data-h={cols[1]}>{d.docs.exits[exit]}</TableCell>
                  <TableCell data-h={cols[2]}>
                    {codesOfExit(exit).length ? (
                      <ul className="docs-codes">
                        {codesOfExit(exit).map((code) => (
                          <li key={code} id={code.toLowerCase().replace(/_/g, "-")}>
                            <code>{code}</code>
                            {Object.hasOwn(t.notes, code) ? (
                              <>
                                {": "}
                                <Prose lang={lang} text={t.notes[code]!} />
                              </>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="t-small">-</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p>
          <Prose lang={lang} text={t.usage} />
        </p>
      </section>
    ),
  };
}
