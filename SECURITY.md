# Security

This repository holds the website of Toolips, served at
[toolips.efolusi.com](https://toolips.efolusi.com). A security problem here is
one in the site itself: its pages, its headers and Content-Security-Policy, its
middleware, or its deploy workflow.

## Report a problem

Please do not open a public issue for a security problem. Report it privately,
through the private reporting of the Toolips command line, which also takes
reports about this site:

1. Open the [Security tab of sgnd/toolips](https://github.com/sgnd/toolips/security).
2. Click **Report a vulnerability**, and say that the problem is in the website.

Include what you found, how to reproduce it, and what an attacker could do with
it. Once it is fixed, the next release of the site says that a security fix
shipped.

## Supported versions

Only the release that the live site serves gets fixes. `GET /healthz` names it.
