"use client";

// The catalog: every kind of file toolips works on, each a Meridian FeatureCard with its tools, and above it a
// search field, the availability chips and the kind chips that filter it. Built from one data file
// (src/lib/catalog.json), so a tool joins without a redesign, and so Meridian 2.19.0's integrations grid
// (efolusi/meridian#529) can replace this FeatureGrid by kind without changing the words or the filter.
//
// Choosing a chip or typing re-flows the cards; each glides from its old place to the new one (250 ms, none under
// reduced motion). A polite status line says how many available tools show. Without a script the filter bar is not
// shown (src/app/site.css) and every tool is listed.

import { Badge } from "@efolusi/meridian/display/Badge.js";
import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { FeatureCard, FeatureGrid } from "@efolusi/meridian/marketing/FeatureCard.js";
import { Reveal } from "@efolusi/meridian/marketing/Reveal.js";
import { useLayoutEffect, useRef, useState } from "react";

import { icon } from "~/components/icons/names";
import { KINDS, type CatalogKind } from "~/lib/catalog";
import type { Locale } from "~/lib/locales";

/** The four kinds on a tone, by kind and not by place, so a new order of the kinds moves no colour to another card. */
const TONES: Record<string, "cocoa" | "copper" | "sand" | "olive"> = { documents: "cocoa", images: "copper", qr: "sand", checksums: "olive" };
/** How many available tools a kind shows on a phone before its "Show all" button; its Coming soon rows always show. */
const PHONE_SHOWN = 4;

export type CatalogWords = {
  find: string;
  findHint: string;
  all: string;
  now: string;
  soon: string;
  availability: string;
  kinds: string;
  none: string;
  showAll: string;
  count: string;
  more: string;
  shown: string;
  experimental: string;
  /** What the Experimental badge means, shown once under the cards. */
  experimentalNote: string;
};

type Filter = "all" | "available" | "soon";

const toolText = (kind: CatalogKind, lang: Locale) =>
  kind.tools.map((tool) => `${tool.name[lang]} ${tool.cmd ?? ""}`.toLowerCase());

/** `experimental` lists the commands the release marks experimental (EXPERIMENTAL in src/lib/cli.ts); their rows get a badge. */
export function Catalog({ id, lang, docsHref, words, experimental }: { id: string; lang: Locale; docsHref: string; words: CatalogWords; experimental: readonly string[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [kind, setKind] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  // The status line speaks only after the reader changed the filter, not when the page loads.
  const [touched, setTouched] = useState(false);
  const cells = useRef(new Map<string, HTMLElement>());
  const before = useRef<Map<string, DOMRect> | null>(null);

  const q = query.trim().toLowerCase();
  const visible = KINDS.map((k) => {
    const texts = toolText(k, lang);
    const tools = k.tools.map((tool, i) => (filter === "all" || tool.status === filter) && (!q || texts[i]!.includes(q)));
    return { k, tools, shown: tools.some(Boolean) && (!kind || k.id === kind) };
  });
  const anyShown = visible.some((v) => v.shown);
  const availableShown = visible.reduce((n, v) => (v.shown ? n + v.k.tools.filter((t, i) => v.tools[i] && t.status === "available").length : n), 0);

  /** Records where each card is, then changes the filter: the layout effect moves each card from there. */
  const change = (apply: () => void) => {
    before.current = new Map([...cells.current].map(([key, node]) => [key, node.getBoundingClientRect()]));
    setTouched(true);
    apply();
  };

  useLayoutEffect(() => {
    const from = before.current;
    if (!from) return;
    before.current = null;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const [key, node] of cells.current) {
      const a = from.get(key);
      if (!a || !a.width || node.hidden) continue;
      const b = node.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (!dx && !dy) continue;
      node.classList.remove("flip");
      node.style.setProperty("transform", `translate(${dx}px,${dy}px)`);
      requestAnimationFrame(() => {
        node.classList.add("flip");
        node.style.removeProperty("transform");
      });
    }
  }, [filter, kind, query]);

  const reset = () =>
    change(() => {
      setQuery("");
      setFilter("all");
      setKind("");
    });

  const chips: [Filter, string][] = [
    ["all", words.all],
    ["available", words.now],
    ["soon", words.soon],
  ];

  return (
    <>
      <div className="cat-bar">
        <div className="cat-search">
          <label htmlFor={`${id}-find`}>{words.find}</label>
          <div className="cat-field">
            <Icon name="search" size={16} />
            <input
              id={`${id}-find`}
              type="search"
              autoComplete="off"
              spellCheck={false}
              placeholder={words.findHint}
              value={query}
              onChange={(e) => {
                const value = e.target.value;
                change(() => setQuery(value));
              }}
            />
          </div>
        </div>
        <div className="cat-chips" role="group" aria-label={words.availability}>
          {chips.map(([value, label]) => (
            <button key={value} type="button" className="cat-chip" aria-pressed={filter === value} onClick={() => change(() => setFilter(value))}>
              {label}
            </button>
          ))}
        </div>
        <div className="cat-kinds" role="group" aria-label={words.kinds}>
          {KINDS.map((k) => (
            <button key={k.id} type="button" className="cat-chip cat-kind" aria-pressed={kind === k.id} onClick={() => change(() => setKind(kind === k.id ? "" : k.id))}>
              {k.name[lang]}
            </button>
          ))}
        </div>
      </div>
      <FeatureGrid className={q ? "cat-grid is-searching" : "cat-grid"}>
        {visible.map(({ k, tools, shown }) => {
          const available = k.tools.filter((t) => t.status === "available").length;
          const listId = `${id}-${k.id}-list`;
          return (
            <Reveal
              key={k.id}
              className="cat-cell"
              data-kind={k.id}
              data-open={open[k.id] ? "" : undefined}
              hidden={!shown}
              ref={(node: HTMLElement | null) => {
                if (node) cells.current.set(k.id, node);
                else cells.current.delete(k.id);
              }}
            >
              <FeatureCard
                tone={TONES[k.id]}
                icon={icon(k.icon)}
                title={k.name[lang]}
                body={k.line[lang]}
                as="h3"
                badge={
                  available ? (
                    <Badge variant="success" size="page">
                      {words.count.replace("{a}", String(available))}
                    </Badge>
                  ) : (
                    <Badge variant="soon" size="page" lang={lang} />
                  )
                }
              >
                <ul className="cat-list" id={listId}>
                  {k.tools.map((tool, i) =>
                    tool.status === "available" ? (
                      <li key={tool.id} className={i >= PHONE_SHOWN ? "cat-item cat-extra" : "cat-item"} data-state="available" hidden={!tools[i]}>
                        <a href={`${docsHref}/${tool.cmd!.split(" ").join("-")}`}>
                          <Icon name="circle-check" size={16} className="cat-ok" />
                          <span className="cat-name">{tool.name[lang]}</span>
                          <code>{tool.cmd}</code>
                          {experimental.includes(tool.cmd!) ? (
                            <Badge variant="warning" size="page" className="cat-flag">
                              {words.experimental}
                            </Badge>
                          ) : null}
                        </a>
                      </li>
                    ) : (
                      <li key={tool.id} className="cat-item cat-soon" data-state="soon" hidden={!tools[i]}>
                        <span className="cat-row">
                          <Icon name="clock" size={16} />
                          <span className="cat-name">{tool.name[lang]}</span>
                        </span>
                        <Badge variant="soon" size="page" lang={lang} />
                      </li>
                    ),
                  )}
                </ul>
                {/* The button counts the available tools it brings in, so it stands only where it brings some: not while
                    only Coming soon rows show, nor during a search, which already shows every match. */}
                {available > PHONE_SHOWN && filter !== "soon" && !q ? (
                  <button
                    type="button"
                    className="cat-more-btn"
                    aria-expanded={Boolean(open[k.id])}
                    aria-controls={listId}
                    onClick={() => setOpen({ ...open, [k.id]: !open[k.id] })}
                  >
                    <Icon name="chevron-down" size={16} />
                    {words.more.replace("{a}", String(available))}
                  </button>
                ) : null}
              </FeatureCard>
            </Reveal>
          );
        })}
      </FeatureGrid>
      {experimental.length ? (
        <p className="t-small cat-note">
          <strong>{words.experimental}:</strong> {words.experimentalNote}
        </p>
      ) : null}
      <div className="cat-empty" hidden={anyShown}>
        <p>{words.none}</p>
        <button type="button" className="cat-chip" onClick={reset}>
          {words.showAll}
        </button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {touched ? words.shown.replace("{a}", String(availableShown)) : ""}
      </p>
    </>
  );
}
