// The download page: the install line, Scoop on Windows, the six archives with the steps to install one by hand, three ways to check a download, and how
// to remove toolips.

import { CopyField } from "@efolusi/meridian/code/CopyField.js";
import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { Hero } from "@efolusi/meridian/marketing/Hero.js";
import { PostCard } from "@efolusi/meridian/marketing/PostCard.js";
import { Section, SectionHead } from "@efolusi/meridian/marketing/Section.js";
import type { Metadata } from "next";

import { icon } from "~/components/icons/names";
import { Art } from "~/components/Art";
import { Page } from "~/components/Page";
import { Run } from "~/components/Run";
import { rich } from "~/components/Text";
import { ARCHIVES, CHECKED_RELEASE, DOWNLOAD_URL, HAND_LINES, INSTALL_LINE, README_LINES, RELEASE_URL, RUNS, SCOOP_LINES, UNINSTALL_LINES, type RunLine } from "~/lib/cli";
import { say } from "~/lib/facts";
import { dictionaries } from "~/lib/i18n";
import { pageMetadata } from "~/lib/metadata";
import { pageLang, type LangParams } from "~/lib/page-lang";

export async function generateMetadata(props: LangParams): Promise<Metadata> {
  const lang = await pageLang(props);
  return pageMetadata(lang, "/download", dictionaries[lang].download);
}

const commands = (lines: readonly string[]): RunLine[] => lines.map((line) => ["c", line] as const);

export default async function DownloadPage(props: LangParams) {
  const lang = await pageLang(props);
  const d = dictionaries[lang];
  const t = d.download;
  const checks: { lines: readonly RunLine[]; host?: string }[] = [
    { lines: RUNS.fileCheck },
    { lines: commands([README_LINES.attest]), host: `README ${CHECKED_RELEASE}` },
    { lines: commands([README_LINES.build]), host: `README ${CHECKED_RELEASE}` },
  ];
  return (
    <Page lang={lang} path="/download">
      <Section tone="band-strong" className="hero-band page-band install-band">
        <Hero
          align="start"
          title={say(lang, t.h1)}
          sub={t.lead}
          visual={
            <div className="hero-pic">
              <Art name="download" lang={lang} />
            </div>
          }
          proof={<CopyField value={INSTALL_LINE} label={d.chrome.copyLabel} />}
        />
      </Section>

      <Section>
        <SectionHead title={t.archivesH} lede={t.archivesLead} />
        <div className="scoop">
          <div>
            <div className="hd">
              <span className="brand-tile">
                <img src="/brand/windows.svg" width={24} height={24} alt="" />
              </span>
              <h3 className="t-h3">{t.scoopH}</h3>
            </div>
            <p>{rich(lang, t.scoopLead)}</p>
          </div>
          <Run lines={commands(SCOOP_LINES)} host="PowerShell" />
        </div>
        <div className="dl">
          {ARCHIVES.map((archive) => (
            <div className="os" key={archive.os}>
              <div className="hd">
                <span className="brand-tile">
                  <img src={`/brand/${archive.brand}.svg`} width={24} height={24} alt="" />
                </span>
                <h3 className="t-h3">{archive.os}</h3>
              </div>
              {archive.files.map((file) => (
                <a className="file" key={file} href={`${DOWNLOAD_URL}${file}`}>
                  <Icon name="download" size={16} />
                  <span>{file}</span>
                  <Icon name="arrow-up-right" size={16} />
                </a>
              ))}
            </div>
          ))}
        </div>
        <p className="t-small more sig-links">
          <a href={RELEASE_URL}>
            <Icon name="github" size={16} />
            {CHECKED_RELEASE}
          </a>
          <a href={`${DOWNLOAD_URL}checksums.txt`}>
            <Icon name="file-text" size={16} />
            checksums.txt
          </a>
          <a href={`${DOWNLOAD_URL}checksums.txt.sig`}>
            <Icon name="key-round" size={16} />
            checksums.txt.sig
          </a>
        </p>
        <div className="hand">
          <div>
            <h3 className="t-h3">{t.handH}</h3>
            <p>{rich(lang, t.handLead)}</p>
            <p className="t-small">{rich(lang, t.handPath)}</p>
          </div>
          <Run lines={commands(HAND_LINES)} host="Terminal" />
        </div>
      </Section>

      <Section tone="band">
        <SectionHead title={t.checkH} />
        <ol className="safe-steps">
          {t.steps.map((step, k) => (
            <li key={step.title}>
              <PostCard tone={(["sand", "copper", "olive"] as const)[k]} icon={icon(step.icon)} label={step.title} meta={`${k + 1}/3`} text={rich(lang, step.body)}>
                <Run lines={checks[k]!.lines} host={checks[k]!.host} />
              </PostCard>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="uninstall">
        <div className="faq-split uninstall-split">
          <SectionHead title={t.uninstallH} lede={rich(lang, t.uninstallLead)} />
          <Run lines={commands(UNINSTALL_LINES)} host={`README ${CHECKED_RELEASE}`} size="display" />
        </div>
      </Section>
    </Page>
  );
}
