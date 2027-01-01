# Live authorization candidate

The candidate in `lib/authorization-proof.ts` is a policy model with an injected, trusted verifier. It is **not connected to the application**. No existing session is invalidated by this change.

## Shared Auth contract boundary

The inspected Auth source checks active realm membership in `realmAccessAllowed` at OAuth authorization, continuation and consent. Membership revocation also revokes provider tokens and attempts session revocation. An already issued AutoSales JWT is independent of those sessions. The inspected source does not establish a supported per-request membership introspection contract for AutoSales. UserInfo or a valid JWT alone must not be treated as a fresh membership decision.

AutoSales currently has subject ownership checks, not a separate role registry. The proposed permission decision can only narrow existing operations. It must never replace record ownership checks or introduce a new role grant.

## Proposed integration gate

1. Obtain an Auth-owner-approved, read-only live decision contract. Require authoritative active membership for the exact issuer, client, realm and subject, plus any applicable operation entitlement. Authenticate the service and bind each response to a fresh server-generated request ID and operation. Do not accept browser-supplied claims, cache positive decisions, or treat token validity as membership.
2. Implement and independently review the trusted adapter against that contract. Bound its timeout and deny on errors, missing or mismatched proof. Preserve normal OIDC MFA, PKCE, state and nonce. The candidate deliberately provides no default adapter.
3. Apply the guard after session authentication and before every protected read or mutation, including server actions, PDF exports and workspace access. Keep existing ownership and status checks. Verify actual route and action entry points with synthetic revoked and unavailable decisions. Define the race window between a decision and a write with the Auth owner.
4. Only after approval, prove the integration against the protected existing synthetic stage. Test revocation with an already issued app session, denied permissions and provider outage. Check normal MFA and cleanup. Until then, the existing eight-hour session exposure remains.

## Local evidence

`bun test tests/authorization-proof.test.ts` proves the policy rejects a revoked membership or permission even when a synthetic session still has a subject. It also checks missing, unavailable, mismatched and replayed proof. These tests use a synthetic authoritative verifier and do not establish a hosted Auth contract or runtime enforcement.
