# Security

This repository holds the website of Toolips, served at
[toolips.efolusi.com](https://toolips.efolusi.com). A security problem here is
one in the site itself: its pages, its headers and Content-Security-Policy, its
middleware, or its deploy workflow.

## Report a problem

Please do not open a public issue for a security problem. Report it privately:

1. Open the [Security tab](https://github.com/efolusi/toolips/security) of this repository.
2. Click **Report a vulnerability**.

Include what you found, how to reproduce it, and what an attacker could do with
it. Once it is fixed, the next release of the site says that a security fix
shipped.

A problem in the Toolips command line belongs to
[sgnd/toolips](https://github.com/sgnd/toolips/security).

## Supported versions

Only the release that the live site serves gets fixes. `GET /healthz` names it.
