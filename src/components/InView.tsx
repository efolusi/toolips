"use client";

// A section moment: its part gets the class `seen` once it comes into view, and the CSS of that part plays its
// motion once (src/app/site.css). Under reduced motion, or with no IntersectionObserver, it is seen at once, so
// nothing stays hidden. Without a script the part has no `mo-js` above it and shows as it is.

import { useEffect, useRef, type ReactNode } from "react";

export function InView({
  as: Tag = "div",
  className,
  children,
  threshold = 0.35,
  lineDelay,
}: {
  as?: "div" | "ol";
  className: string;
  children: ReactNode;
  threshold?: number;
  /** Prints the lines of a terminal inside one by one: the first after `start` ms, then every `step` ms. */
  lineDelay?: { selector: string; start: number; step: number };
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (lineDelay) {
      node.querySelectorAll<HTMLElement>(lineDelay.selector).forEach((line, k) => line.style.setProperty("transition-delay", `${lineDelay.start + k * lineDelay.step}ms`));
    }
    const show = () => {
      node.classList.add("seen");
      node.querySelectorAll(".art").forEach((a) => a.classList.add("run"));
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      show();
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          show();
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [threshold, lineDelay]);
  return (
    <Tag ref={ref as never} className={className}>
      {children}
    </Tag>
  );
}
