"use client";

// The search of the docs home, as Komando's: a combobox over every docs page (title, group, description), eight rows,
// arrow keys and Enter, Escape to close, and Ctrl or Cmd plus / to jump to it. It searches the titles, groups and
// descriptions, not the page text. Without a script it is hidden, and the full list of pages below it is the way in.

import { Icon } from "@efolusi/meridian/icons/Icon.js";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { icon } from "~/components/icons/names";

export type SearchItem = { href: string; title: string; group: string; description: string };

const ROWS = 8;

/** The items that hold every word of the query, best first: a title match before a description match. */
export function matchItems(items: readonly SearchItem[], query: string): SearchItem[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const score = (item: SearchItem) => {
    const title = item.title.toLowerCase();
    const all = `${title} ${item.group.toLowerCase()} ${item.description.toLowerCase()}`;
    if (!words.every((w) => all.includes(w))) return -1;
    return words.filter((w) => title.includes(w)).length * 2 + (title.startsWith(words[0]!) ? 1 : 0);
  };
  return items
    .map((item, i) => ({ item, i, s: score(item) }))
    .filter((r) => r.s >= 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, ROWS)
    .map((r) => r.item);
}

/**
 * One result, in the listbox pattern: the option itself is the thing a reader hears, once, with no link inside it to
 * be read a second time. Focus stays in the input; Enter or a press opens the page.
 */
export function SearchOption({ id, item, selected, onHover }: { id: string; item: SearchItem; selected: boolean; onHover?: () => void }) {
  return (
    <li
      id={id}
      role="option"
      aria-selected={selected}
      className="docs-search__opt"
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => window.location.assign(item.href)}
      onMouseEnter={onHover}
    >
      <span className="docs-search__title">{item.title}</span>
      <span className="docs-search__group t-small">{item.group}</span>
      <span className="docs-search__desc t-small">{item.description}</span>
    </li>
  );
}

export function DocsSearch({ items, labels }: { items: readonly SearchItem[]; labels: { label: string; placeholder: string; hint: string; none: string; results: string } }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const listId = `${id}-list`;
  const found = useMemo(() => matchItems(items, query), [items, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const shown = open && query.trim() !== "";
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (found.length ? (a + 1) % found.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (found.length ? (a - 1 + found.length) % found.length : 0));
    } else if (e.key === "Enter" && shown && found[active]) {
      e.preventDefault();
      window.location.assign(found[active]!.href);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="docs-search">
      <label htmlFor={`${id}-input`} className="docs-search__label">
        {labels.label}
      </label>
      <div className="docs-search__field">
        <Icon name={icon("search")} size={16} aria-hidden="true" />
        <input
          ref={input}
          id={`${id}-input`}
          type="search"
          role="combobox"
          aria-expanded={shown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={shown && found[active] ? `${id}-opt-${active}` : undefined}
          aria-describedby={`${id}-hint`}
          autoComplete="off"
          placeholder={labels.placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
      </div>
      <p id={`${id}-hint`} className="docs-search__hint t-small">
        {labels.hint}
      </p>
      <ul id={listId} role="listbox" aria-label={labels.label} className="docs-search__list" hidden={!shown}>
        {found.map((item, i) => (
          <SearchOption key={item.href} id={`${id}-opt-${i}`} item={item} selected={i === active} onHover={() => setActive(i)} />
        ))}
      </ul>
      <p className="sr-only" role="status">
        {shown ? (found.length ? labels.results.replace("{a}", String(found.length)) : labels.none) : ""}
      </p>
      {shown && !found.length ? <p className="docs-search__none t-small">{labels.none}</p> : null}
    </div>
  );
}
