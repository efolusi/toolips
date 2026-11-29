// The addresses a reader of Toolips sees, in one place. Pages, metadata, legal
// text and links read them from here instead of typing a host.
//
// Not here, on purpose: the API base URL, cookie domains and the mail sender.
// Those belong to the running service and wait for the API host under
// efolusi.com (gaps row TL51). See src/lib/api.ts.

/** The Toolips site. */
export const SITE_ADDRESS = "https://toolips.efolusi.com";

/** The site without the scheme, for text such as "toolips.efolusi.com/status". */
export const SITE_HOST = new URL(SITE_ADDRESS).host;

/** Efolusi sign-in: Toolips has no password of its own. */
export const SIGN_IN_ADDRESS = "https://my.efolusi.com";

/** The company site. */
export const EFOLUSI_ADDRESS = "https://efolusi.com";

/** Where a reader writes to us. The privacy page already named this mailbox. */
export const CONTACT_EMAIL = "hi@efolusi.com";

/** The sign-in page a reader opens from "Sign in". */
export const SIGN_IN_URL = `${SIGN_IN_ADDRESS}/sign-in`;
