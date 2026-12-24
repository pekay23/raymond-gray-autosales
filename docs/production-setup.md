# Production setup and review record

This record captures the current Auto Sales production identity and hosting configuration.

Production Auth client registration and the Cloudflare Worker deployment are configured. Auth realm membership controls app access; the app prints the generic staff label “Sales Representative” on payment receipts. The authenticated OIDC subject remains available in the internal audit record and personal email addresses are not printed.

## Identity provider client

- Owner: Raymond Gray Limited, Auto Sales operations
- Client: `raymond-gray-autosales-prod` (confidential web client)
- Issuer: `https://auth.raymond-gray.org/api/auth`
- Callback: `https://autosales.raymond-gray.org/api/auth/callback/raymond-gray`
- Post-logout: local `/login`; central logout behavior and exact URI to be confirmed against the deployed provider
- Scopes: `openid profile email`
- Protocol: maintained Auth.js OIDC integration; authorization code with state, nonce and PKCE; server-managed session
- Product access: active membership in the shared Auth AutoSales realm; no app-local account allowlist or public signup
- Secret owner and rotation: unassigned
- Session: eight hours; Secure, HttpOnly, same-site framework-managed cookies in production
- Review date: pending

The shared-auth contract requires exact callback/logout registration and independent checks for state, nonce, PKCE, issuer, audience and signature. Auth project operations instructions require a reviewed plan before production secret-store or user-provisioning changes.

## Hosting and data

- Git repository: `https://github.com/pekay23/raymond-gray-autosales` (private)
- Cloudflare Worker: `raymond-gray-autosales` (deployed from GitHub Actions)
- Production branch: `main`
- CI must pass tests, lint and build before a change can merge to `main`; production deployment must run only from `main`.
- Neon project: `RG-AutoSales` (created; migration applied)
- Migration: `db/001_receipts.sql`
- Database credentials must be kept as encrypted Cloudflare Worker secrets and GitHub Actions must not receive the production database URL.
- Custom hostname: `autosales.raymond-gray.org`, routed to the production Cloudflare Worker.
- Cloudflare Worker secrets hold the OIDC client secret and database URL. The obsolete `AUTOSALES_ALLOWED_SUBJECTS` variable has been removed.
- No per-user OIDC subject allowlist is required in Cloudflare or GitHub. Realm membership is administered in the shared Auth service.
- This GitHub account's current plan rejected required rulesets on a private repository. GitHub Actions runs checks on pull requests, but GitHub does not enforce them as merge requirements on this plan. The workflow's production job itself depends on successful checks.

## Invoice defaults from the supplied workbook

1. Legal entity and contact: Raymond Gray Limited, 3rd Mukose Link, Accra, 0501 010 108, contactus@raymond-gray.org.
2. Numbering: sequential `RG-INV-YYYY-######` invoices and `RG-RCT-YYYY-######` payment receipts.
3. Currency and rounding: GHS, two decimal places. Tax is optional and entered as an amount.
4. Delivery: Accra is GHS 100, free only for orders above GHS 1,000; other locations are quoted before issue.
5. Terms and payment instructions: due on receipt. Stanbic Bank, Head Office Branch; Raymond Gray Limited; account `9040001776511`; bank transfer or cheque.
6. Payment receipt records include the authenticated staff subject, amount, method, reference, timestamp and receipt number.

These values follow the supplied workbook. Auth realm membership authorizes entry to the app; AutoSales's existing business rules continue to govern invoice and receipt operations.
