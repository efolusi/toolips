// The home page: what toolips is, its catalog, why files stay put, three numbers, a safe second run, the two
// readers of one command, the same rules in every command, the install line, questions, and a QR code it made.

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@efolusi/meridian/display/Card.js";
import { Stat } from "@efolusi/meridian/data/Stat.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@efolusi/meridian/data/Table.js";
import { CopyField } from "@efolusi/meridian/code/CopyField.js";
import { Button } from "@efolusi/meridian/forms/Button.js";
import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { Counter } from "@efolusi/meridian/marketing/Counter.js";
import { Hero } from "@efolusi/meridian/marketing/Hero.js";
import { Marquee } from "@efolusi/meridian/marketing/Marquee.js";
import { PostCard } from "@efolusi/meridian/marketing/PostCard.js";
import { Section, SectionHead } from "@efolusi/meridian/marketing/Section.js";
import { Stage } from "@efolusi/meridian/marketing/Stage.js";
import type { Metadata } from "next";

import { icon } from "~/components/icons/names";
import { Art } from "~/components/Art";
import { CatalogSection } from "~/components/CatalogSection";
import { Faq } from "~/components/Faq";
import { HeroThread } from "~/components/HeroThread";
import { InView } from "~/components/InView";
import { Page } from "~/components/Page";
import { Run } from "~/components/Run";
import { rich } from "~/components/Text";
import { CHECKED_RELEASE, COMMANDS, HERO_CALLS, INSTALL_LINE, PDF_SHOW, RUNS, SAMPLE_QR } from "~/lib/cli";
import { AGENTS, AVAILABLE_TOOLS, EXIT_CODES, say } from "~/lib/facts";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { pageMetadata } from "~/lib/metadata";
import { pageLang, type LangParams } from "~/lib/page-lang";

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  const lang = await pageLang(props);
  return pageMetadata(lang, "/", dictionaries[lang].home);
}

/** The command types of the rules matrix, in its column order. */
const MATRIX_TYPES = ["document", "image", "file", "network", "security", "agent"] as const;
const CELL_ICON = { host: "globe", read: "eye", bak: "archive" } as const;
const AGENT_BRANDS = [
  ["claude-code", AGENTS[0]],
  ["codex", AGENTS[1]],
  ["cursor", AGENTS[2]],
  ["gemini", AGENTS[3]],
] as const;
const SYSTEMS = [
  ["apple", "macOS (darwin)"],
  ["linux", "linux"],
  ["windows", "windows"],
] as const;

function Matrix({ lang }: { lang: Locale }) {
  const t = dictionaries[lang].home;
  return (
    <div className="mx mx-rows">
      <Table label={say(lang, t.mxH)} aria-label={say(lang, t.mxH)}>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">
              <span className="sr-only">{t.mxRule}</span>
            </TableHead>
            {MATRIX_TYPES.map((type) => (
              <TableHead key={type} scope="col">
                <code>{type}</code>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {t.mxRows.map((row) => (
            <TableRow key={row.rule}>
              <TableHead scope="row">{say(lang, row.rule)}</TableHead>
              {row.cells.map((cell, i) =>
                cell === "yes" ? (
                  <TableCell key={i} className="mx-yes">
                    <Icon name="circle-check" size={16} />
                    <span className="sr-only">{t.mxCells.yes}</span>
                  </TableCell>
                ) : (
                  <TableCell key={i} className="mx-note">
                    <Icon name={CELL_ICON[cell as keyof typeof CELL_ICON]} size={16} />
                    <span>{t.mxCells[cell as keyof typeof CELL_ICON]}</span>
                  </TableCell>
                ),
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default async function HomePage(props: LangParams) {
  const lang = await pageLang(props);
  const d = dictionaries[lang];
  const t = d.home;
  const page = (path: string) => localizedPath(lang, path);
  const numbers = [AVAILABLE_TOOLS.length, EXIT_CODES.length, 0];
  const runs = [RUNS.merge, RUNS.again, RUNS.dry];

  return (
    <Page lang={lang} path="">
      <Section tone="band-strong" className="hero-band">
        <Hero
          align="start"
          actionsWidth="full"
          title={t.h1}
          sub={say(lang, t.sub)}
          actions={
            <Button href="#catalog" shape="pill" size="xl" variant="secondary" iconLeft="arrow-down-right">
              {t.browse}
            </Button>
          }
          proof={
            <span className="proof">
              <Icon name="badge-check" size={16} />
              {say(lang, t.proof)}
            </span>
          }
          visual={
            <HeroThread
              words={{ ...t.thread, person: d.chrome.person, agent: d.chrome.agent }}
              runs={{ calls: HERO_CALLS, pdfShow: PDF_SHOW, showFooter: `document pdf show, Toolips ${CHECKED_RELEASE}` }}
            />
          }
        />
      </Section>

      <Marquee label={t.marqueeLabel} items={[...t.marquee]} />

      <Section id="catalog">
        <SectionHead title={t.catH} lede={say(lang, t.catLead)} />
        <CatalogSection id="home" lang={lang} />
        {/* The tools page left the header nav (header standard, 2026-12-26): this is its link from the Product page. */}
        <div className="cat-all">
          <Button href={page("/tools")} shape="pill" size="lg" variant="secondary" iconLeft="arrow-right">
            {t.catAll}
          </Button>
        </div>
      </Section>

      <Section tone="band" className="split-band" id="local">
        <div className="split">
          <div className="split-wide">
            <InView className="stage-seen">
              <Stage art={<Art name="local" lang={lang} />} className="stage-local">
                <div className="stage-term wrap-term">
                  <Run lines={RUNS.tls} />
                </div>
              </Stage>
            </InView>
          </div>
          <div className="split-narrow">
            <SectionHead title={t.localH} lede={rich(lang, t.localLead)} />
            <ul className="points">
              {t.localPoints.map((point) => (
                <li key={point.title}>
                  <span className="disc">
                    <Icon name={icon(point.icon)} size={20} />
                  </span>
                  <b>{point.title}</b>
                  <p>{rich(lang, point.body)}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section tone="band-dark" className="num-band">
        <SectionHead title={say(lang, t.numH)} />
        <div className="num-row">
          {t.nums.map((num, k) => (
            <Card key={num.label} size="page" className="num-card">
              <CardContent>
                <Stat label={num.label} value={<Counter value={numbers[k]!} locale={lang} />} hint={rich(lang, num.hint, { commands: COMMANDS.length })} />
              </CardContent>
            </Card>
          ))}
        </div>
      </Section>

      <Section className="safe-sec">
        <div className="safe-head">
          <SectionHead title={t.safeH} lede={rich(lang, t.safeLead)} />
          <div className="safe-art">
            <Art name="safe" lang={lang} />
          </div>
        </div>
        <InView as="ol" className="safe-steps">
          {t.steps.map((step, k) => (
            <li key={step.title}>
              <PostCard tone={(["sand", "copper", "olive"] as const)[k]} icon={icon(step.icon)} label={step.title} meta={`${k + 1}/3`} text={step.body}>
                <Run lines={runs[k]!} />
              </PostCard>
            </li>
          ))}
        </InView>
      </Section>

      <Section ruled id="agents">
        <SectionHead title={t.agentH} lede={rich(lang, t.agentLead)} align="center" />
        <InView className="readers" lineDelay={{ selector: ".json-term .ef-term__line", start: 300, step: 60 }}>
          <div className="reader">
            <p className="who-l">
              <Icon name={icon("user-round")} size={16} />
              {d.chrome.person}
            </p>
            <Run lines={RUNS.strip} size="display" />
          </div>
          <div className="same" aria-hidden="true">
            <span>
              <Icon name={icon("arrow-left-right")} size={16} />
              {t.sameCmd}
            </span>
          </div>
          <div className="reader">
            <p className="who-l">
              <Icon name="bot" size={16} />
              {d.chrome.agent}
            </p>
            <Run lines={RUNS.stripJson} size="display" className="json-term" />
          </div>
        </InView>
        <div className="skill-split">
          <Card size="page" className="skill-card">
            <CardHeader>
              <CardTitle as="h3" size="display">
                {t.skillH}
              </CardTitle>
              <CardDescription>{rich(lang, t.skillBody)}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="agents-row">
                {AGENT_BRANDS.map(([file, name]) => (
                  <span key={file}>
                    <span className="brand-tile">
                      <img src={`/brand/${file}.svg`} width={20} height={20} alt="" />
                    </span>
                    {name}
                  </span>
                ))}
              </div>
              <Run lines={RUNS.skill} />
            </CardContent>
          </Card>
          <div className="skill-art">
            <Art name="agent" lang={lang} />
          </div>
        </div>
      </Section>

      <Section tone="band" className="mx-band">
        <SectionHead title={t.mxH} lede={say(lang, t.mxLead)} />
        <Matrix lang={lang} />
      </Section>

      <Section className="install-sec">
        <SectionHead title={t.installH} lede={say(lang, t.installLead)} align="center" />
        <div className="install-c">
          <CopyField value={INSTALL_LINE} label={d.chrome.copyLabel} />
          <div className="os-row">
            {SYSTEMS.map(([file, name]) => (
              <span key={file} className="os-chip">
                <span className="brand-tile">
                  <img src={`/brand/${file}.svg`} width={20} height={20} alt="" />
                </span>
                {name}
              </span>
            ))}
          </div>
          <Button href={page("/download")} shape="pill" size="lg" variant="secondary" iconLeft="arrow-right">
            {t.installMore}
          </Button>
        </div>
      </Section>

      <Section ruled id="faq">
        <div className="faq-split">
          <div>
            <SectionHead title={t.faqH} lede={say(lang, t.faqMore)} />
            <Button href={page("/docs")} shape="pill" size="lg" variant="secondary" iconLeft="book-open">
              {d.chrome.readDocs}
            </Button>
          </div>
          <Faq lang={lang} items={t.faq} />
        </div>
      </Section>

      <Section tone="band-strong" className="close-band">
        <div className="split close-split">
          <div className="split-wide">
            <SectionHead title={t.closeH} lede={say(lang, t.closeLead)} />
            <div className="close-actions">
              <Button href={page("/download")} shape="pill" size="xl" iconLeft="download">
                {d.chrome.nav.download}
              </Button>
              <Button href={page("/docs")} shape="pill" size="xl" variant="secondary" iconLeft="book-open">
                {d.chrome.readDocs}
              </Button>
            </div>
          </div>
          <div className="split-narrow">
            <InView className="qr-seen">
              <Card size="page" className="qr-card2">
                <Run lines={RUNS.qr} className="wrap-term" />
                <img className="qr" src={SAMPLE_QR.src} width={SAMPLE_QR.width} height={SAMPLE_QR.height} alt={say(lang, t.qrAlt)} />
              </Card>
            </InView>
          </div>
        </div>
      </Section>
    </Page>
  );
}
