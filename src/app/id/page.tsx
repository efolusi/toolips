import { Landing } from "~/components/Landing";
import { landingMetadata } from "~/lib/metadata";

/** The Indonesian landing page. See ../en/page.tsx for why both are real routes. */
export const metadata = landingMetadata("id");

export default function IndonesianLandingPage() {
  return <Landing locale="id" />;
}
