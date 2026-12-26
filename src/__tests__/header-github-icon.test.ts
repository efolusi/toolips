import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
const header = read("components/SiteHeader.tsx");
const css = read("app/site.css");
/** The GitHub link of the header bar, from its <a to its </a>. */
const ghLink = (() => {
  const at = header.indexOf('className="icon-btn gh-btn');
  if (at < 0) return "";
  return header.slice(header.lastIndexOf("<a", at), header.indexOf("</a>", at) + 4);
})();
const themeButton = header.match(/<button className="([^"]*theme-btn[^"]*)"/)?.[1] ?? "";

describe("header GitHub control", () => {
  it("is the icon alone: no word inside the link", () => {
    expect(ghLink).not.toBe("");
    const inner = ghLink.slice(ghLink.indexOf(">") + 1, ghLink.lastIndexOf("</a>"));
    expect(inner).toMatch(/<Icon name="github" size=\{20\} \/>/);
    expect(inner.replace(/<Icon[^>]*\/>/g, "").trim()).toBe("");
  });

  it("has an accessible name, a tooltip text and the repo link", () => {
    expect(ghLink).toMatch(/aria-label="GitHub"/);
    expect(ghLink).toMatch(/data-tip="GitHub"/);
    expect(ghLink).toMatch(/href=\{REPO_URL\}/);
  });

  it("shares the theme button's box class and icon size", () => {
    expect(themeButton.split(" ")).toContain("icon-btn");
    expect(ghLink).toMatch(/className="icon-btn /);
    expect(header).toMatch(/<Icon name="moon" size=\{20\}/);
  });

  it("shows its tooltip on keyboard focus, not on hover alone", () => {
    expect(css).toMatch(/\.gh-btn::after\{content:attr\(data-tip\)[^}]*opacity:0/);
    expect(css).toMatch(/\n\.gh-btn:focus-visible::after\{opacity:1\}/);
    expect(css).toMatch(/@media \(hover:hover\)\{\.gh-btn:hover::after\{opacity:1\}\}/);
  });

  it("grows to the 44 px tap size on a phone with the other header tools", () => {
    expect(css).toMatch(/@media \(pointer:coarse\),\(max-width:760px\)\{\.icon-btn,[^{]*\{min-width:var\(--tap-min\);height:var\(--tap-min\)\}\}/);
  });
});
