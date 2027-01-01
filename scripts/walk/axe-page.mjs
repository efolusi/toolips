// axe-page.mjs: the parts of accessibility-check.mjs that need no browser of their own, so walk-scripts.test.ts can run
// them: the rule set, which part of the walk to read, the comparison of the page list, and what makes the check fail.
import AxeBuilder from "@axe-core/playwright";

/** WCAG 2.0 to 2.2, levels A and AA. `target-size` (2.5.8) is off in axe until its tag `wcag22aa` asks for it. */
export const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
export const THEMES = ["light", "dark"];
export const WIDTHS = [390, 1280];

/**
 * Runs axe on a page with the rules of TAGS and returns its result. `options()` replaces everything set on the builder
 * before it, so it comes first and `withTags()` after it. The answer names the rule set axe ran: without every tag, or
 * without the target size rule, this throws. resultTypes: axe lists every node for violations only, one node per rule
 * for the rest, which makes the run shorter.
 */
export async function scan(page) {
  const result = await new AxeBuilder({ page }).options({ resultTypes: ["violations"] }).withTags(TAGS).analyze();
  const ran = result.toolOptions?.runOnly?.values ?? [];
  if (ran.length !== TAGS.length || TAGS.some((tag) => !ran.includes(tag))) throw new Error(`axe ran the tags [${ran.join(", ")}], not [${TAGS.join(", ")}]`);
  const rules = [result.violations, result.passes, result.incomplete, result.inapplicable].flat().map((r) => r.id);
  if (!rules.includes("target-size")) throw new Error("axe did not run the rule target-size");
  return result;
}

/** The themes and widths to read: all of them, or the one WALK_THEME and the one WALK_WIDTH name. */
export function partOf(env) {
  const pick = (name, all) => {
    if (!env[name]) return all;
    const found = all.filter((value) => String(value) === env[name]);
    if (!found.length) throw new Error(`${name} is ${env[name]}, not one of ${all.join(", ")}`);
    return found;
  };
  return { themes: pick("WALK_THEME", THEMES), widths: pick("WALK_WIDTH", WIDTHS) };
}

/** What differs between the pages the walk found and the pages sitemap.xml lists, one phrase per page. */
export function listFaults(found, listed) {
  return [
    ...listed.filter((path) => !found.includes(path)).map((path) => `${path} is in sitemap.xml, but the walk did not find it`),
    ...found.filter((path) => !listed.includes(path)).map((path) => `${path} is a page of the walk, but not in sitemap.xml`),
  ];
}

/** Throws unless the page itself gave the expected answer: no other status, and no redirect to another page. */
export function checkAnswer(response, url, status = 200) {
  if (!response) throw new Error("no answer");
  if (response.status() !== status) throw new Error(`answered ${response.status()}, not ${status}`);
  if (response.url() !== url) throw new Error(`went to ${response.url()}`);
}

/** Every reason to fail, one line each; an empty list is a pass. `read` counts the page runs axe finished. */
export function failures({ jobs, read, left, errors, pageFaults, failing }) {
  const lines = [...pageFaults.map((fault) => `pages: ${fault}`), ...errors.map((error) => `error: ${error}`)];
  if (left) lines.push(`time: stopped near the limit, ${left} page run(s) left; the lines below are what was found so far`);
  if (!jobs || read < jobs) lines.push(`read ${read} of ${jobs} page runs`);
  if (failing) lines.push(`${failing} serious or critical node(s)`);
  return lines;
}
