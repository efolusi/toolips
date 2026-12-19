// GET /healthz: the release this Worker serves, so a check from outside can
// tell a new deploy from the old one. The site has no database or other
// dependency to check.

import { releaseMarker } from "~/lib/release";

export const dynamic = "force-static";

export function GET(): Response {
  return Response.json({ ok: true, release: releaseMarker() }, { headers: { "cache-control": "no-store" } });
}
