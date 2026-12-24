// The release a build was made from, for GET /healthz (src/app/healthz/route.ts) and the <meta name="release"> of every
// page (src/app/[lang]/layout.tsx, src/app/global-not-found.tsx).
//
// next.config.mjs bakes the commit of the build (GITHUB_SHA, set by GitHub
// Actions) into RELEASE_SHA. A build anywhere else, or a value that is not a
// full commit id, says "local".

export function releaseMarker(env: Record<string, string | undefined> = { RELEASE_SHA: process.env.RELEASE_SHA }): string {
  const sha = env.RELEASE_SHA ?? "";
  return /^[0-9a-f]{40}$/.test(sha) ? sha : "local";
}
