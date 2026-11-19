# Production setup and review record

This record captures the implementation and connection checklist for the Auto Sales production deployment.

## Identity provider client

- Owner: Raymond Gray Limited, Auto Sales operations
- Client: `raymond-gray-autosales-prod` (confidential web client)
- Issuer: `https://auth.raymond-gray.org/api/auth`
- Callback: `https://autosales.raymond-gray.org/api/auth/callback/raymond-gray`
- Post-logout: local `/login`; central logout behavior and exact URI to be confirmed against the deployed provider
- Scopes: `openid profile email`
- Protocol: maintained Auth.js OIDC integration; authorization code with state, nonce and PKCE; server-managed session
- Product access: exact OIDC subjects approved in `AUTOSALES_ALLOWED_SUBJECTS`; no signup or access based on email
- Secret owner and rotation: unassigned
- Session: eight hours; Secure, HttpOnly, same-site framework-managed cookies in production
- Review date: pending

The shared-auth contract requires exact callback/logout registration and independent checks for state, nonce, PKCE, issuer, audience and signature. Auth project operations instructions require a reviewed plan before production secret-store or user-provisioning changes.

## Hosting and data

- Git repository: `raymond-gray-autosales` (to be created)
- Vercel project: `raymond-gray-autosales` (to be created/linked)
- Production branch: `main`
- CI must pass tests, lint and build before a change can merge to `main`; production deployment must run only from `main`.
- Neon project: `RG-AutoSales` (to be created)
- Migration: `db/001_receipts.sql`
- Database credentials must be kept as Vercel encrypted environment variables and GitHub Actions must not receive the production database URL.
- Custom hostname requested: `autosales.raymond-gray.org`; Cloudflare DNS should point to the Vercel project target with proxy mode set according to Vercel's domain instructions.

## Invoice defaults from the supplied workbook

1. Legal entity and contact: Raymond Gray Limited, 3rd Mukose Link, Accra, 0501 010 108, contactus@raymond-gray.org.
2. Numbering: sequential `RG-INV-YYYY-######` invoices and `RG-RCT-YYYY-######` payment receipts.
3. Currency and rounding: GHS, two decimal places. Tax is optional and entered as an amount.
4. Delivery: Accra is GHS 100, free only for orders above GHS 1,000; other locations are quoted before issue.
5. Terms and payment instructions: due on receipt. Stanbic Bank, Head Office Branch; Raymond Gray Limited; account `9040001776511`; bank transfer or cheque.
6. Payment receipt records include the authenticated staff subject, amount, method, reference, timestamp and receipt number.

These values follow the supplied workbook. Access remains limited to immutable OIDC subjects explicitly listed in `AUTOSALES_ALLOWED_SUBJECTS`.
