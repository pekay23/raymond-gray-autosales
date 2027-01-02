# AutoSales membership decision contract for Auth review

## Existing boundaries

- Issuer `https://auth.raymond-gray.org/api/auth`
- Client ID `WeeDmZXFjbTitptScAYKOEkFfAEDONsD`
- Realm `raymond-gray-autosales`
- Callback `https://autosales.raymond-gray.org/api/auth/callback/raymond-gray`
- Identity key is the verified OIDC subject. Email is never an authorization key.

Shared Auth owns identity, MFA and active realm membership. AutoSales owns record ownership, invoice status rules and any future business or site permissions. There is no separate AutoSales role registry today.

The inspected Auth source checks membership at authorization, continuation and consent. It does not establish a supported per-request decision API in the AutoSales integration. The eight-hour app JWT remains valid independently of central logout or membership removal.

## Proposed private contract for Auth review

Confirm whether the existing scoped membership API can satisfy these requirements. No endpoint, token, scope or grant is assumed to exist.

- Proposed service-token audience `https://auth.raymond-gray.org` and scope `autosales:membership:check`. Auth must confirm or replace these exact proposed values and bind the caller to the AutoSales client and realm. The token is an application credential, never a user credential. Do not reuse an OIDC client secret without Auth approval.
- A server-only request carries the verified subject, issuer, client ID, realm and a fresh request ID. Auth checks active membership, active realm/client and verified identity against its current store. It returns an authenticated decision bound to those exact fields and request ID. Do not return identity details or grant business permissions.
- Auth must reject unauthorized callers, cross-client/realm requests and missing subjects. No automatic enrollment, email lookup or mutation. Confirm timeout, replay handling, signing or authenticated transport, and outage behavior before implementation.
- AutoSales checks the decision on every protected workspace request, server action and PDF export. Deny on missing, stale, mismatched, unavailable or negative proof. Apply local ownership, status and business permissions after the membership check. Never trust a browser-provided proof.
- Existing JWT cookies cannot be revoked by clearing one browser cookie. To prevent an old session regaining access after reapproval, agree on a durable per-session revocation or membership-generation mechanism and require a new normal MFA login after revocation. Define the decision-to-write race window and transaction policy with the owner.

## Evidence and gaps

`tests/authorization-proof.test.ts` exercises a synthetic authoritative verifier, including stale proof replay, denial and outage. `lib/authorization-proof.ts` is an unconnected policy model. The actual actions and worker do not call it. `tests/oidc-contract.test.ts` checks configuration and callbacks with a mocked Auth.js factory. SQL fixture tests cover record ownership and unauthenticated denial.

The Auth owner must confirm the real scoped API and service authentication contract. AutoSales then needs an adapter, complete protected-entry-point wiring, durable session invalidation and entry-point tests. Protected hosted synthetic MFA, revocation and cleanup remain unverified. No hosted activation is authorized by this document.
