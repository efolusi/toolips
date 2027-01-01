"use client";

// A moment of a section: its part gets the class `seen` when it comes into view, and the CSS of that part plays its
// motion (src/app/site.css); a picture inside gets `run`, and its links pulse. Every such motion comes to rest within
// five seconds on its finished frame, and plays again when the visitor scrolls back to it; a picture also plays again
// when it is pointed at. No control starts or stops it. Under reduced motion, or with no IntersectionObserver, the part
// is seen at once and rests. Without a script the part has no `mo-js` above it and shows as it is.

import { useEffect, useRef, type ReactNode } from "react";

/** Starts the links of every picture in `node` again from their first frame. */
function runPictures(node: HTMLElement) {
  node.querySelectorAll<HTMLElement>(".art").forEach((art) => {
    art.classList.remove("run");
    void art.offsetWidth; // a new frame, so the animation starts over
    art.classList.add("run");
  });
}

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
  /** Marks the lines of a terminal inside one by one: the first after `start` ms, then every `step` ms. The text always shows. */
  lineDelay?: { selector: string; start: number; step: number };
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (lineDelay) {
      node.querySelectorAll<HTMLElement>(lineDelay.selector).forEach((line, k) => line.style.setProperty("animation-delay", `${lineDelay.start + k * lineDelay.step}ms`));
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      node.classList.add("seen");
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.classList.add("seen");
            runPictures(node);
          } else if (entry.intersectionRatio === 0) {
            // Out of view: ready to play again when the visitor scrolls back.
            node.classList.remove("seen");
            node.querySelectorAll(".art").forEach((art) => art.classList.remove("run"));
          }
        }
      },
      { threshold: [0, threshold] },
    );
    io.observe(node);
    const pictures = [...node.querySelectorAll<HTMLElement>(".art")];
    const replay = () => runPictures(node);
    pictures.forEach((art) => art.addEventListener("pointerenter", replay));
    return () => {
      io.disconnect();
      pictures.forEach((art) => art.removeEventListener("pointerenter", replay));
    };
  }, [threshold, lineDelay]);
  return (
    <Tag ref={ref as never} className={className}>
      {children}
    </Tag>
  );
}
