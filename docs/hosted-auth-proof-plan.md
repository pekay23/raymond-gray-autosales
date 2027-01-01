# AutoSales hosted Auth proof

Status — local configuration and SQL authorization tests only. Hosted sign-in and MFA remain unverified. This plan grants no permission to activate staging or change identities.

## Contract

Production uses issuer `https://auth.raymond-gray.org/api/auth`, client ID `WeeDmZXFjbTitptScAYKOEkFfAEDONsD` and exact callback `https://autosales.raymond-gray.org/api/auth/callback/raymond-gray`. The client registration is managed by shared Auth. Confirm its realm is `raymond-gray-autosales`, confidential client authentication and PKCE S256 are required, and its registered callback is exact. The app requests `openid profile email` with PKCE, state and nonce.

The existing synthetic stage uses issuer `https://raymond-gray-auth-staging.mazisiparkes.workers.dev/api/auth`, client `cloudflare-autosales-fixture` and callback `https://raymond-gray-autosales-staging.mazisiparkes.workers.dev/api/auth/callback/raymond-gray`. Confirm registration and existing bindings with the Auth owner before testing. The stage has a separate fixture subject allowlist. Production relies on shared Auth to enforce active membership and MFA before releasing authorization; the app does not independently verify membership or MFA claims.

## Approval and execution

After the Auth owner confirms the VMMS pilot and rollback are complete, obtain approval for one bounded session using only the existing protected AutoSales stage, existing synthetic approved and denied identities, and existing isolated fixture database. The Auth owner operates normal sign-in and MFA privately. Confirm the denied identity has no AutoSales membership and the approved identity has explicit active approval. If either identity, registration, MFA enrollment or binding is missing, stop for separate owner approval. No new credentials, grants, resources or production changes are included.

1. Confirm exact issuer, client and callback metadata and JWKS availability with the Auth owner. Do not record tokens, cookies, secrets, passwords or personal identifiers.
2. Sign in as the approved synthetic identity through normal MFA. Verify the callback establishes a secure app session, the workspace opens, and a synthetic draft and PDF work within the isolated fixture.
3. Sign in as the denied synthetic identity in a separate clean browser context. Verify Auth denies authorization, no app session is issued, and direct workspace and server-action requests are denied. Test pending or suspended membership and incomplete MFA only if existing approved fixture states support them.
4. With an approved isolated test harness, verify wrong state, nonce, PKCE verifier, issuer, audience and signature fail closed. Verify another synthetic subject cannot read, issue, pay or export the first subject's records. Do not alter the shared pilot to manufacture these states.
5. Sign out locally, confirm the app session no longer works, and close the test contexts. Have the owner retire any test sessions and remove only records explicitly approved for cleanup from the isolated fixture. Retain pass/fail evidence without credentials.

## Session limitation

The app uses an eight-hour JWT session. Membership is checked by Auth during sign-in; existing app sessions are not rechecked against the registry on every request. Immediate revocation and central logout therefore remain unproven. Confirm the acceptable revocation window with the owner before release. Local sign-out does not establish central logout.

## Local evidence

`bun test tests/oidc-contract.test.ts` exercises the actual app configuration and callbacks with a mocked Auth.js factory in isolated processes. It checks the configured issuer, client, scopes, protocol checks, session subject and fixture allowlist. It cannot prove provider enforcement or token validation. `bun run test:fixtures` exercises SQL ownership, unauthenticated denial, invoice and receipt operations against disposable PGlite when `RG_FIXTURE_AUTH_PACKAGE` points to the isolated fixture dependencies. The Cloudflare stage workflow builds and dry-runs without uploading.
