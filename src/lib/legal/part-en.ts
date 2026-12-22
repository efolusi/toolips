import { CONTACT_EMAIL, SITE_HOST } from "../addresses";
import { REPO_URL } from "../cli";
import { SECURITY_EMAIL } from "./base/legal-base-en.js";
import { LEGAL_PATHS, type DeletionPage, type LegalPart } from "./part";

/**
 * The Toolips part of the Terms of service and the Privacy notice, in
 * English. The base text every Efolusi product shares is composed around it
 * (base section ids such as `device` and `third-party` are link targets
 * here). Say only what is built today: the command line of the checked
 * release (src/lib/cli.ts, its README and SECURITY.md) and this website
 * (src/middleware.ts sets the `lang` cookie, src/lib/csp.ts lets the
 * analytics beacon in).
 */
const links = { terms: LEGAL_PATHS.terms.en, privacy: LEGAL_PATHS.privacy.en };

export const termsPart: LegalPart = {
  links,
  meta: {
    title: "Terms of service · Toolips",
    description: "The terms for the Toolips command line and this website.",
  },
  title: "Toolips terms of service",
  scope: [
    {
      ul: [
        "**Toolips**, a command line that runs on your device. See [Toolips](#toolips).",
        `**${SITE_HOST}**, this website. See [This website](#site).`,
      ],
    },
  ],
  sections: [
    {
      id: "toolips",
      head: "Toolips",
      blocks: [
        "Toolips is a command line for your PDFs, images, QR codes and TLS checks. It runs on your own computer, so [Software that runs on your device](#device) applies to it. We run no Toolips service for you, and you do not sign up with us to use Toolips.",
        "The `document`, `image`, `file` and `security` commands work on files on your device and never use the network. The `network` commands connect to the host you name. See [The network commands](#network). Toolips keeps no settings, cache or log.",
        "The source code is published by Sugeng Agung Suganda under the GNU Affero General Public License, version 3 (AGPL-3.0). A commercial licence is available for uses the AGPL does not fit. See [Open-source licences](#licences).",
      ],
    },
    {
      id: "network",
      head: "The network commands",
      blocks: [
        "`network tls check` and `network http show` connect to the host you name, and `network http show` follows redirects, also to other hosts. `network dns show` and `network email check` ask your DNS resolver, or the server you name with `--server`. `network domain list` asks crt.sh, a public certificate log service. Each of them is run by another company or community, so [Services of other companies](#third-party) applies.",
        "Check only hosts and domains that you may check. See [Using the products fairly](#use).",
      ],
    },
    {
      id: "coming",
      head: "Apps and the hosted service",
      blocks: [
        "A web app, apps for Mac, iPhone and iPad, and a hosted service are coming soon. The apps and the hosted service will have a paid plan, also coming soon. None of them is offered today, and their terms are added to this page on the day one of them is. The command line stays free and open source.",
      ],
    },
    {
      id: "site",
      head: "This website",
      blocks: [
        `${SITE_HOST} describes Toolips and links to its source code and releases. It has no sign-in, no form and no payment.`,
      ],
    },
    {
      id: "reports",
      head: "Security reports",
      blocks: [
        `To report a security issue in Toolips or in this website, email ${SECURITY_EMAIL} privately with the details, or choose Report a vulnerability in the [Security tab](${REPO_URL}/security) of the source code.`,
      ],
    },
  ],
};

export const privacyPart: LegalPart = {
  links,
  meta: {
    title: "Privacy notice · Toolips",
    description: "What personal data the Toolips command line and this website handle.",
  },
  title: "Toolips privacy notice",
  scope: [
    {
      ul: [
        "**Toolips**, a command line that runs on your device. See [Toolips](#toolips).",
        `**${SITE_HOST}**, this website. See [This website](#site).`,
      ],
    },
  ],
  sections: [
    {
      id: "toolips",
      head: "Toolips",
      blocks: [
        "Toolips runs on your device, so [Software on your device](#device) applies to it. We receive none of the data it handles: not your files, not what the commands write, not the hosts you look up.",
        "Toolips sends no usage data. The `document`, `image`, `file` and `security` commands never use the network. Only the `network` commands connect to other computers, and only when you run them. See [The network commands](#network).",
        "The install line downloads the release from GitHub and checks its checksum. GitHub handles that download under its own privacy notice.",
      ],
    },
    {
      id: "network",
      head: "The network commands",
      blocks: [
        "When you run a `network` command, your device connects to the host you named, to the hosts a redirect leads to, to your DNS resolver, or to crt.sh for `network domain list`. They see the IP address of your device and what you asked for, and handle it under their own privacy notices. We take no part in it.",
      ],
    },
    {
      id: "deletion",
      head: "Deleting your data",
      blocks: [
        "The Toolips command line gives us no data about you, so there is nothing of it for us to delete. To delete what Toolips wrote, delete the output files where you saved them, the program itself, and the skill folders that `toolips agent skill install` wrote: `~/.claude/skills/toolips` and `~/.agents/skills/toolips`. For an install with `--project`, the same folders sit inside that project folder. A run that was stopped can leave a folder named `.toolips-stage-*` beside the file it was writing.",
        `If you wrote to us, we keep your message for as long as we need it to answer you and to keep a record of the exchange. Legal basis: legitimate interests. You can ask us to delete it: [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}).`,
      ],
    },
    {
      id: "site",
      head: "This website",
      blocks: [
        "This website sets one cookie of its own, `lang`, which remembers the language you read it in, for one year. Legal basis: legitimate interests.",
        "Cloudflare serves the website for us and runs its visit statistics. As with any website, it processes the IP address of your device and the request it makes, to deliver the page and to keep the website secure. It also tells the website the country of the request, which the website uses only to choose the language of the first page you see. To protect the website, Cloudflare can set cookies of its own. Legal basis: legitimate interests. Cloudflare keeps request logs for us for at most 7 days, and we keep no other copy. See [How long we keep data](#retention).",
        "**Visit statistics:** Cloudflare Web Analytics runs on this website. It reports page views and page load times to Cloudflare and sets no cookie. Legal basis: legitimate interests, to see how the website is used and how fast it loads.",
      ],
    },
  ],
};

/**
 * The data deletion page: the privacy notice's own section on deleting data,
 * with the base sections it rests on. Every section comes from the composed
 * privacy notice, so the page cannot say something the notice does not.
 */
export const deletionPage: DeletionPage = {
  meta: {
    title: "Data deletion · Toolips",
    description: "How to delete what Toolips wrote on your device, and how to ask us to delete data we hold.",
  },
  title: "Deleting your Toolips data",
  intro: [
    `Toolips writes only to your device, so you delete what it wrote there. This page brings together what the [privacy notice](${links.privacy}) says about deleting data.`,
  ],
  sections: ["deletion", "device", "rights", "contact"],
};
