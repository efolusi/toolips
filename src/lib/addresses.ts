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
