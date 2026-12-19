import { SITE_URL } from "~/lib/site-url";
import type { MetadataRoute } from "next";

// dev.* is a preview of unreleased work and must never be indexed next to the
// real site, so it disallows everything. Production allows every page.
export default function robots(): MetadataRoute.Robots {
  const base = SITE_URL;
  if (new URL(base).hostname.startsWith("dev.")) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    // The framework's own error route and the health check are not pages.
    rules: [{ userAgent: "*", allow: "/", disallow: ["/_global-error", "/healthz"] }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
