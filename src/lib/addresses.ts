// The addresses a reader of Toolips sees, in one place. Pages, metadata, legal
// text and links read them from here instead of typing a host.
//
// Not here, on purpose: cookie domains and the mail sender of a running
// service. The site has no sign-in and no API.

/** The Toolips site. */
export const SITE_ADDRESS = "https://toolips.efolusi.com";

/** The site without the scheme, for text such as "toolips.efolusi.com/status". */
export const SITE_HOST = new URL(SITE_ADDRESS).host;

/** The company site. */
export const EFOLUSI_ADDRESS = "https://efolusi.com";

/** Where a reader writes to us. The privacy page already named this mailbox. */
export const CONTACT_EMAIL = "hi@efolusi.com";

/** The security mailbox the shared legal text names (src/lib/legal/base); a test keeps the two equal. */
export const SECURITY_EMAIL = "security@efolusi.com";

/** The source of the command line, and its files a page links to. */
export const REPO_URL = "https://github.com/sgnd/toolips";
/** Where a reader reports a problem or asks a question in the open. */
export const ISSUES_URL = `${REPO_URL}/issues`;
export const RELEASES_URL = `${REPO_URL}/releases`;
export const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;
export const COMMERCIAL_LICENSE_URL = `${REPO_URL}/blob/main/COMMERCIAL_LICENSE.md`;
export const CHANGELOG_URL = `${REPO_URL}/blob/main/CHANGELOG.md`;
export const README_URL = `${REPO_URL}#readme`;
export const AGENTS_URL = `${REPO_URL}/blob/main/AGENTS.md`;
