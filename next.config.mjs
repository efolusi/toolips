import { readdirSync } from "node:fs";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";

import { pagePaths } from "./src/lib/page-paths.mjs";
import { retiredRedirects } from "./retired-redirects.mjs";

// The pages under src/app/[lang] and the files in public/, listed at build time and handed to the middleware, which
// tells a page from a file and from a missing URL without reading the disk (src/middleware.ts).
const pages = pagePaths(fileURLToPath(new URL("./src/app", import.meta.url)));
const publicDir = fileURLToPath(new URL("./public", import.meta.url));
const publicFiles = readdirSync(publicDir, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && !entry.name.startsWith("_") && !entry.name.startsWith("."))
  .map((entry) => `/${relative(publicDir, `${entry.parentPath}/${entry.name}`)}`);

/** @type {import('next').NextConfig} */
const config = {
  // Gate the build on type and lint correctness.
  typescript: { ignoreBuildErrors: false },
  eslint: { ignoreDuringBuilds: false },
  experimental: {
    optimizePackageImports: ["@efolusi/meridian"],
    // The root layout sits under src/app/[lang], so no layout sits above an unknown URL that the middleware never
    // sees (one under /_next/). src/app/global-not-found.tsx answers those.
    globalNotFound: true,
  },
  poweredByHeader: false,
  env: {
    // The commit of the build, for GET /healthz (src/lib/release.ts). GitHub Actions sets GITHUB_SHA.
    RELEASE_SHA: process.env.GITHUB_SHA ?? "",
    TOOLIPS_PAGE_PATHS: JSON.stringify(pages),
    TOOLIPS_PUBLIC_FILES: JSON.stringify(publicFiles),
  },
  reactStrictMode: true,
  // Metadata goes in <head> for every reader. Next streams it into <body> for a browser it does not list as a bot;
  // Lighthouse and any reader outside that list read <head> only.
  htmlLimitedBots: /.*/,
  async redirects() {
    // The pages of the retired web product lead to the pages that hold their content now.
    return retiredRedirects();
  },
  async headers() {
    // Security headers on every response. The Content-Security-Policy is set per page by the middleware
    // (src/middleware.ts): a prerendered page allows its own inline scripts by hash, any other page by a nonce.
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          // The value the efolusi.com zone sets for every host, so the Worker and the zone say the same.
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default config;

import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
if (process.env.NODE_ENV === "development") initOpenNextCloudflareForDev();
