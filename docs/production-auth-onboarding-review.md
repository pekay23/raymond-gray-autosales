# Archived: Production Auth and Deployment Setup — Owner Review

**Status:** Archived on 20 November 2026. This approval plan is superseded by the live shared Auth OIDC integration documented in [production-setup.md](production-setup.md). The app-local subject allowlist described below is no longer used.

**Status:** the Vercel deployment token is stored in GitHub; Auth realm/client creation and user invitations remain pending.

This is the concrete change plan required by `C:\Projects\raymond-gray-auth\AGENTS.md` before production secret-store changes or user provisioning. Review the exact issuer/client/callback, realm access, invite and password flow, deployment token scope, and public receipt label below before those operations are applied.

## Vercel and GitHub deployment credentials

- Vercel team/org ID: `team_xtlPeu6qXAdmKjbOmUWWY35o`
- Vercel project ID: `prj_Z49Qi89gAlHCIItXNwauCIJzBbAP`
- Project: `raymond-gray-autosales`; production hostname: `autosales.raymond-gray.org`.
- GitHub repository: `pekay23/raymond-gray-autosales` (private).
- The two IDs above were verified against the connected Vercel account and are already stored as GitHub Actions repository secrets `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`.
- The owner explicitly directed reuse of an existing full-access Vercel token from one of the named projects. It is stored as GitHub Actions secret `VERCEL_TOKEN`; its value is never written here. The currently available local CLI credential expires on 20 November 2026 and is not suitable for CI.
- Keep the confidential Auth client secret in the Vercel Production environment as `OIDC_CLIENT_SECRET`. Keep the immutable approved Auth subjects in Vercel Production as `AUTOSALES_ALLOWED_SUBJECTS` (comma-separated exact `sub` values, never email addresses). The current GitHub deployment gate also expects these names as GitHub repository secrets; if this duplication is not desired, change the gate to verify their presence in Vercel Production through the CLI without printing values before enabling deployment.
- The database URL and Auth client secret must not be printed, committed, or added to workflow logs.

## Auth client and access namespace

- Issuer: `https://auth.raymond-gray.org/api/auth`.
- Logical realm/access namespace: slug `raymond-gray-autosales`, display name `Raymond Gray Auto Sales`. It shares the issuer and central user store; it is not a separate Keycloak-style realm or isolated user pool.
- Client: `raymond-gray-autosales-prod`, confidential server-side web client.
- Exact callback URI: `https://autosales.raymond-gray.org/api/auth/callback/raymond-gray`.
- Exact post-logout URI: `https://autosales.raymond-gray.org/login`. The Auto Sales app currently ends its local session and returns to `/login`; it does not yet claim to end the central Auth session.
- Scopes: `openid profile email`; Authorization Code with PKCE S256; state and nonce validation; no wildcard URI, public signup, implicit flow, or password grant.
- The generated confidential client secret is stored only in Vercel Production. No role or business authority is added in shared Auth.

## Requested staff access

Create individual invitations for:

- `floowdis@gmail.com`
- `mazisiparkes@gmail.com`

Each identity receives membership only in the `raymond-gray-autosales` realm. The invitation flow requires the recipient to prove the exact verified email with Google, enroll TOTP MFA before OIDC authorization is released, then set their own password in their authenticated account settings after a fresh MFA check. No administrator-created or shared password is used. Public signup and same-email account linking remain disabled. The current Auth deployment has no invitation email sender; invitation links must be shared individually through a private channel after issuance. The app allowlist is populated later with each enrolled user’s exact immutable `sub`, not their email.

No VMMS, platform, remote-support or vehicle-services realm memberships are added. Receipt audit records retain the authenticated immutable subject internally. The printed receipt will show the generic staff label **Sales Representative** and will not show either personal Gmail address.

## Review requested

Approve this exact production change set before it is applied:

1. Vercel project and team IDs plus the owner-requested full-access token are stored in the private GitHub repository secrets.
2. Register the confidential Auto Sales OIDC client with the exact issuer, client ID, callback, post-logout URI and scopes above; store its client secret in Vercel Production.
3. Create the `raymond-gray-autosales` access realm and issue the two individual, verified-email invitations above; grant no other realm access.
4. After each recipient completes verified enrollment and MFA, set their own password and add their exact OIDC subject to `AUTOSALES_ALLOWED_SUBJECTS` in Vercel Production (and GitHub only if retaining the current duplicated-secret deploy gate).
5. Keep the receipt-facing staff label as **Sales Representative**, with no personal email printed.

Approval does not require either person to disclose a password. If the displayed staff label should be `salesrep@raymond-gray.org`, `contact@raymond-gray.org`, or another exact label, replace the generic label before approval.
