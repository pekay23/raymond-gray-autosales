# Production setup and review record

This record captures the implementation and connection checklist for the Auto Sales production deployment.

Production Auth client registration, Vercel deployment token creation, and the requested two-user realm invitations are pending owner review of the exact plan in [production-auth-onboarding-review.md](production-auth-onboarding-review.md). The app prints the generic staff label “Sales Representative” on payment receipts; the authenticated OIDC subject remains available in the internal audit record and personal email addresses are not printed.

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

- Git repository: `https://github.com/pekay23/raymond-gray-autosales` (private)
- Vercel project: `raymond-gray-autosales` (linked to the GitHub repository)
- Production branch: `main`
- CI must pass tests, lint and build before a change can merge to `main`; production deployment must run only from `main`.
- Neon project: `RG-AutoSales` (created; migration applied)
- Migration: `db/001_receipts.sql`
- Database credentials must be kept as Vercel encrypted environment variables and GitHub Actions must not receive the production database URL.
- Custom hostname: `autosales.raymond-gray.org`; Vercel domain configured and Cloudflare CNAME points to `cname.vercel-dns.com` with proxy disabled.
- Vercel runs `npm run verify:deployment` (tests, lint and production build) as its build command and automatic preview deployments are disabled. Production builds are skipped until `OIDC_CLIENT_SECRET` and `AUTOSALES_ALLOWED_SUBJECTS` are populated.
- GitHub Actions workflow `.github/workflows/ci.yml` runs tests, lint and build for pull requests and pushes to `main`. It deploys with the Vercel CLI only when verification succeeds and the `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `OIDC_CLIENT_SECRET`, and `AUTOSALES_ALLOWED_SUBJECTS` repository secrets are present.
- `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` are stored as GitHub repository secrets. A durable Vercel access token is not available through the connected account tools. The locally authenticated Vercel CLI credential expires on 2026-11-20 and was not copied into GitHub. Create a long-lived, narrowly scoped Vercel token in the Vercel dashboard and add it as `VERCEL_TOKEN` directly in GitHub repository settings. Add the reviewed Auth client secret and approved subject IDs there only after Auth production registration is approved; configure the corresponding values in Vercel production environment variables as well.
- This GitHub account's current plan rejected required rulesets on a private repository. GitHub Actions runs checks on pull requests, but GitHub does not enforce them as merge requirements on this plan. The workflow's production job itself depends on successful checks.

## Invoice defaults from the supplied workbook

1. Legal entity and contact: Raymond Gray Limited, 3rd Mukose Link, Accra, 0501 010 108, contactus@raymond-gray.org.
2. Numbering: sequential `RG-INV-YYYY-######` invoices and `RG-RCT-YYYY-######` payment receipts.
3. Currency and rounding: GHS, two decimal places. Tax is optional and entered as an amount.
4. Delivery: Accra is GHS 100, free only for orders above GHS 1,000; other locations are quoted before issue.
5. Terms and payment instructions: due on receipt. Stanbic Bank, Head Office Branch; Raymond Gray Limited; account `9040001776511`; bank transfer or cheque.
6. Payment receipt records include the authenticated staff subject, amount, method, reference, timestamp and receipt number.

These values follow the supplied workbook. Access remains limited to immutable OIDC subjects explicitly listed in `AUTOSALES_ALLOWED_SUBJECTS`.
