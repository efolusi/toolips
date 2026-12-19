// The landing page, in one language.
//
// /en and /id render this same tree with a different dictionary. Server
// component: the copy has to be in the HTML for search engines, so nothing here
// is a client-side language swap. The page leads with the open-source command
// line and says only what the released command line does (src/lib/cli.ts).

import Link from "next/link";
import { CopyButton } from "~/components/CopyButton";
import { Commands, Inline } from "~/components/Inline";
import { SiteFooter, SiteNav } from "~/components/SiteNav";
import {
  AGENT_LINE,
  AGENT_SKILL_URL,
  CHECKED_RELEASE,
  GROUPS,
  INSTALL_LINE,
  LATEST_RELEASE_URL,
  LICENSE_NAME,
  REPO_URL,
  RELEASES_URL,
  ROW_COMMANDS,
  VERIFY_LINE,
} from "~/lib/cli";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { fill } from "~/lib/fill";

const FACTS = { version: CHECKED_RELEASE, license: LICENSE_NAME } as const;

/** A heading of three parts; the middle part is the italic accent. */
function Accented({ parts }: { parts: string[] }) {
  const [lead, accent, trail] = parts;
  return (
    <>
      {lead}
      <span className="lp-script">{accent}</span>
      {trail}
    </>
  );
}

export function Landing({ locale }: { locale: Locale }) {
  return (
    <div style={{ background: "var(--bg-base)", color: "var(--text-primary)" }}>
      <SiteNav locale={locale} />
      <LandingMain locale={locale} />
      <SiteFooter locale={locale} />
    </div>
  );
}

/** Everything between the header and the footer. A sync component, so a test can render it. */
export function LandingMain({ locale }: { locale: Locale }) {
  const t = dictionaries[locale];
  return (
    <main id="main" tabIndex={-1}>
      <section className="lp-hero">
        <div className="lp-wrap">
          <h1 className="lp-h1">
            <Accented parts={t.hero.title} />
          </h1>
          <p className="lp-hero__sub">{t.hero.lead}</p>
          <div id="install" className="lp-install">
            <Commands lines={[INSTALL_LINE, VERIFY_LINE]} label={t.hero.installLabel} />
            <CopyButton text={INSTALL_LINE} label={t.hero.copy} copied={t.hero.copied} failed={t.hero.copyFailed} />
            <p className="lp-install__note">
              {t.hero.installNote}{" "}
              <a href={RELEASES_URL}>{t.hero.releasesLabel}</a>.
            </p>
          </div>
          <div className="lp-actions-row">
            <Link href={localizedPath(locale, "/#commands")} className="lp-pill lp-pill--primary">
              {t.hero.commands}
            </Link>
            <a href={REPO_URL} className="lp-pill lp-pill--outline">
              {t.hero.source}
            </a>
          </div>
          <p className="lp-proof">
            <span className="lp-proof__dot" aria-hidden="true" />
            <span>{fill(t.hero.proof, FACTS)}</span>
          </p>
        </div>
      </section>

      <section id="commands" className="lp-section">
        <div className="lp-wrap">
          <div className="lp-head">
            <h2 className="lp-h2">
              <Accented parts={t.commands.title} />
            </h2>
            <p className="lp-lede">{fill(t.commands.lede, FACTS)}</p>
          </div>
          {GROUPS.map((group) => (
            <div key={group.id} className="lp-group">
              <h3 className="lp-group__title">{t.commands.groups[group.id]}</h3>
              <ul className="lp-rows">
                {group.rows.map((id) => {
                  const row = t.commands.rows[id];
                  return (
                    <li key={id} className="lp-row">
                      <div>
                        <h4>{row.title}</h4>
                        <p>
                          <Inline text={row.body} />
                        </p>
                      </div>
                      <Commands lines={ROW_COMMANDS[id]} label={row.label} />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="private" className="lp-section">
        <div className="lp-wrap">
          <div className="lp-head">
            <h2 className="lp-h2">
              <Accented parts={t.private.title} />
            </h2>
          </div>
          <ul className="lp-points">
            {t.private.points.map((point) => (
              <li key={point.title}>
                <h3>{point.title}</h3>
                <p>
                  <Inline text={point.body} />
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="agents" className="lp-section">
        <div className="lp-wrap lp-split">
          <div>
            <h2 className="lp-h2">
              <Accented parts={t.agents.title} />
            </h2>
            <p className="lp-split__body">
              <Inline text={t.agents.body} />
            </p>
            <p className="lp-split__note">
              <Inline text={t.agents.note} />
            </p>
            <a href={AGENT_SKILL_URL} className="lp-link">
              {t.agents.skillLink}
            </a>
          </div>
          <Commands lines={[AGENT_LINE]} label={t.agents.label} />
        </div>
      </section>

      <section id="faq" className="lp-section">
        <div className="lp-wrap">
          <div className="lp-head">
            <h2 className="lp-h2">{t.faq.title}</h2>
          </div>
          <div className="lp-faq">
            {t.faq.items.map((item) => (
              <div key={item.q} className="lp-faq__item">
                <h3>{item.q}</h3>
                <p>
                  <Inline text={item.a} />
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-band">
        <div className="lp-wrap">
          <h2 className="lp-h2">
            <Accented parts={t.band.title} />
          </h2>
          <p>
            <Inline text={t.band.body} />
          </p>
          <a href={LATEST_RELEASE_URL} className="lp-pill lp-pill--cream">
            {t.band.cta}
          </a>
        </div>
      </section>
    </main>
  );
}
