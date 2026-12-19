import { Landing } from "~/components/Landing";
import { landingMetadata } from "~/lib/metadata";

/**
 * The English landing page.
 *
 * Both languages live under their own prefix, /en and /id, so neither is a
 * special case and every canonical and alternate has an obvious shape. A real
 * route rather than a client-side toggle: the copy has to be in the HTML for
 * search engines, and a reader arriving from a shared link must get their
 * language without a flash of the other one first. `/` has no page: the
 * middleware sends it to /en or /id.
 */
export const metadata = landingMetadata("en");

export default function EnglishLandingPage() {
  return <Landing locale="en" />;
}
