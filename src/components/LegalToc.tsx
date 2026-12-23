"use client";

// The side list of a legal page: one link per section. The link of the section being read is marked current
// (aria-current), so the list shows where the reader is; every row has the same padding and rounded corners in hover
// and when current (src/app/site.css, .legal-toc).

import { useEffect, useState } from "react";

export function LegalToc({ head, sections }: { head: string; sections: readonly { id: string; head: string }[] }) {
  const [current, setCurrent] = useState("");
  useEffect(() => {
    const nodes = sections.map((s) => document.getElementById(s.id)).filter((n): n is HTMLElement => Boolean(n));
    if (!nodes.length || !("IntersectionObserver" in window)) return undefined;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = nodes.find((n) => seen.get(n.id));
        if (first) setCurrent(first.id);
      },
      { rootMargin: "-80px 0px -60% 0px" },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [sections]);
  return (
    <nav className="legal-toc" aria-label={head}>
      <p>{head}</p>
      <ol>
        {sections.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-current={s.id === current ? "true" : undefined}>
              {s.head}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
