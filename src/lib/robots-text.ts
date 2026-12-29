// The text of /robots.txt (src/app/robots.txt/route.ts). Production allows every page to every crawler, names the AI
// crawlers so the policy reads at a glance, and gives each group the one Content-Signal line every Efolusi site
// shares (the agent readiness standard: search, AI answers and training all allowed). dev.* is a preview of
// unreleased work and must never be indexed next to the real site, so it disallows everything.

/** The use of the pages each crawler may make: https://contentsignals.org. The same line on every Efolusi site. */
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes";

/** The AI crawlers named one by one: search crawlers, training crawlers, then fetchers that act for a user. */
export const AI_CRAWLERS = [
  "OAI-SearchBot",
  "Claude-SearchBot",
  "PerplexityBot",
  "Amzn-SearchBot",
  "DuckAssistBot",
  "Meta-WebIndexer",
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Bytespider",
  "Amazonbot",
  "ChatGPT-User",
  "Claude-User",
  "Perplexity-User",
] as const;

/** The paths no crawler needs: the framework's own error route and the health check are not pages. */
export const NOT_PAGES = ["/_global-error", "/healthz"] as const;

export function robotsText(base: string): string {
  if (new URL(base).hostname.startsWith("dev.")) return "User-agent: *\nDisallow: /\n";
  const group = (agent: string) => [`User-agent: ${agent}`, "Allow: /", ...NOT_PAGES.map((path) => `Disallow: ${path}`), `Content-Signal: ${CONTENT_SIGNAL}`, ""];
  return [...AI_CRAWLERS.flatMap(group), ...group("*"), `Sitemap: ${base}/sitemap.xml`, ""].join("\n");
}
