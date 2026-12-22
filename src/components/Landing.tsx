// The landing page, in one language.
//
// /en and /id render this same tree with a different dictionary. Server
// component: the copy has to be in the HTML for search engines, so nothing here
// is a client-side language swap.
//
// The page shows what runs today and what is coming soon. What runs today is
// shown as real output of the checked release (SAMPLES in src/lib/cli.ts) or
// listed under "works today" with the commands behind it (TODAY); everything
// else carries the "Coming soon" mark. A part not built yet is never written as
// working.

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { CopyButton } from "~/components/CopyButton";
import { Commands, Inline, Runs } from "~/components/Inline";
import { SiteFooter, SiteNav } from "~/components/SiteNav";
import {
  AGENT_LINE,
  AGENT_SKILL_URL,
  INSTALL_LINE,
  LICENSE_NAME,
  RELEASES_URL,
  SAMPLE_QR,
  SAMPLES,
  TRACKS,
  VERIFY_LINE,
} from "~/lib/cli";
import { fill } from "~/lib/fill";
import { dictionaries, type Locale } from "~/lib/i18n";
import { localizedPath } from "~/lib/locale-routing";
import { PRICING_ANCHOR } from "../../retired-redirects.mjs";

export function Landing({ locale }: { locale: Locale }) {
  return (
    <div className="tl-page">
      <SiteNav locale={locale} />
      <LandingMain locale={locale} />
      <SiteFooter locale={locale} />
    </div>
  );
}

/** A mark that says whether a line runs today or is coming soon. Text, never colour alone. */
function State({ kind, children }: { kind: "today" | "planned"; children: string }) {
  return <span className={`tl-state tl-state--${kind}`}>{children}</span>;
}

/** Everything between the header and the footer. A sync component, so a test can render it. */
export function LandingMain({ locale }: { locale: Locale }) {
  const t = dictionaries[locale];
  const jobs = t.runs.jobs;
  return (
    <main id="main" tabIndex={-1}>
      <section className="tl-hero" aria-labelledby="tl-hero-title">
        <div className="tl-wrap tl-hero__grid">
          <div>
            <h1 id="tl-hero-title" className="tl-h1">
              {t.hero.title}
            </h1>
            <p className="tl-hero__lead">{t.hero.lead}</p>
            <div id="install" className="tl-install">
              <div className="tl-install__head">
                <p className="tl-install__label">{t.hero.installLabel}</p>
                <State kind="today">{t.state.today}</State>
                <CopyButton text={INSTALL_LINE} label={t.hero.copy} copied={t.hero.copied} failed={t.hero.copyFailed} />
              </div>
              <Commands lines={[INSTALL_LINE, VERIFY_LINE]} label={t.hero.installLabel} />
              <p className="tl-install__note">
                {t.hero.installNote} <a href={RELEASES_URL}>{t.hero.releasesLabel}</a>. {t.hero.updateNote}
              </p>
            </div>
            <Link href={localizedPath(locale, "/#runs")} className="tl-more">
              {t.hero.more}
            </Link>
          </div>
          <div className="tl-hero__result">
            <Runs runs={[SAMPLES.qr]} label={t.hero.qrLabel} />
            {/* A plain <img>: the file is the one the release wrote, at its own size, and the
                Worker runs no image optimizer that could change it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="tl-qr"
              src={SAMPLE_QR.src}
              width={SAMPLE_QR.width}
              height={SAMPLE_QR.height}
              alt={t.hero.qrAlt}
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      <section id="runs" className="tl-section" aria-labelledby="tl-runs-title">
        <div className="tl-wrap">
          <div className="tl-sechead">
            <State kind="today">{t.state.today}</State>
            <h2 id="tl-runs-title" className="tl-h2">
              {t.runs.title}
            </h2>
            <p className="tl-lede">{t.runs.lede}</p>
          </div>
          <article className="tl-job">
            <div className="tl-job__text">
              <h3>{jobs.pdf.title}</h3>
              <p>
                <Inline text={jobs.pdf.body} />
              </p>
            </div>
            <Runs runs={[SAMPLES.merge, SAMPLES.move, SAMPLES.list]} label={jobs.pdf.label} />
          </article>
          <article className="tl-job tl-job--flip">
            <div className="tl-job__text">
              <h3>{jobs.refuse.title}</h3>
              <p>
                <Inline text={jobs.refuse.body} />
              </p>
            </div>
            <Runs runs={[SAMPLES.again]} label={jobs.refuse.label} />
          </article>
          <article className="tl-job">
            <div className="tl-job__text">
              <h3>{jobs.hash.title}</h3>
              <p>
                <Inline text={jobs.hash.body} />
              </p>
            </div>
            <Runs runs={[SAMPLES.hash]} label={jobs.hash.label} />
          </article>
          <Link href={localizedPath(locale, "/#roadmap")} className="tl-more">
            {t.runs.roadmapLink}
          </Link>
        </div>
      </section>

      <section id="agents" className="tl-section tl-agents" aria-labelledby="tl-agents-title">
        <div className="tl-wrap tl-agents__grid">
          <Runs runs={[SAMPLES.jsonError]} label={t.agents.label} />
          <div className="tl-agents__text">
            <h2 id="tl-agents-title" className="tl-h2">
              {t.agents.title}
            </h2>
            <p>
              <Inline text={t.agents.body} />
            </p>
            <p>
              <Inline text={t.agents.skillBody} />
            </p>
            <Commands lines={[AGENT_LINE]} label={t.agents.skillLabel} />
            <p className="tl-note">
              <Inline text={t.agents.note} />
            </p>
            <a href={AGENT_SKILL_URL} className="tl-more">
              {t.agents.skillLink}
            </a>
          </div>
        </div>
      </section>

      <section id="roadmap" className="tl-section" aria-labelledby="tl-roadmap-title">
        <div className="tl-wrap">
          <div className="tl-sechead">
            <h2 id="tl-roadmap-title" className="tl-h2">
              {t.roadmap.title}
            </h2>
            <p className="tl-lede">{t.roadmap.lede}</p>
          </div>
          <div className="tl-tracks">
            {TRACKS.map((id) => {
              const track = t.roadmap.tracks[id];
              return (
                <section key={id} className="tl-track" aria-labelledby={`tl-track-${id}`}>
                  <h3 id={`tl-track-${id}`}>{track.title}</h3>
                  <div data-state="today">
                    <State kind="today">{t.state.today}</State>
                    {track.today.length > 0 ? (
                      <ul>
                        {track.today.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="tl-track__none">{t.roadmap.nothingYet}</p>
                    )}
                  </div>
                  <div data-state="planned">
                    <State kind="planned">{t.state.planned}</State>
                    <ul>
                      {track.planned.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </section>
              );
            })}
          </div>
          <div id={PRICING_ANCHOR} className="tl-beyond" data-state="planned">
            <div className="tl-beyond__head">
              <h3>{t.roadmap.beyond.title}</h3>
              <State kind="planned">{t.state.planned}</State>
            </div>
            <dl className="tl-beyond__list">
              {t.roadmap.beyond.items.map((item) => (
                <div key={item.title}>
                  <dt>{item.title}</dt>
                  <dd>{item.body}</dd>
                </div>
              ))}
            </dl>
            <p className="tl-note">
              {fill(t.roadmap.beyond.note, { license: LICENSE_NAME })}{" "}
              <a href={RELEASES_URL}>{t.roadmap.beyond.releasesLink}</a>.
            </p>
          </div>
        </div>
      </section>

      <section id="faq" className="tl-section" aria-labelledby="tl-faq-title">
        <div className="tl-wrap tl-faq__grid">
          <h2 id="tl-faq-title" className="tl-h2">
            {t.faq.title}
          </h2>
          {/* Native <details>: Tab reaches each question, Enter or Space opens it, and
              the answer is in the HTML and opens without JavaScript. */}
          <div>
            {t.faq.items.map((item) => (
              <details key={item.q} className="tl-faq__item">
                <summary className="tl-faq__q">
                  <span>{item.q}</span>
                  <ChevronDown className="tl-faq__icon" size={20} strokeWidth={2} aria-hidden="true" />
                </summary>
                <div className="tl-faq__a">
                  <p>
                    <Inline text={item.a} />
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
