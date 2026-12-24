# Raymond Gray Auto Sales

Internal invoice workspace for Raymond Gray automotive parts sales. Sign-in uses the shared Raymond Gray Auth OIDC service; Auth grants access through the AutoSales realm. The app keeps its own server-side session and Neon Postgres stores saved draft invoices.

## Current operating status

The workspace generates sequentially numbered sales invoices and payment receipts, records amounts paid, supports printing to PDF, and exports invoice data to CSV and Excel-compatible `.xls`. Accra delivery defaults to GHS 100 and becomes free above GHS 1,000; other delivery is entered as a quote. Tax is optional and entered as an amount. These defaults follow the supplied workbook.

## Local setup

1. Copy `.env.example` to `.env.local` and fill in the OIDC client and Neon connection settings.
2. Ask an Auth administrator to invite the account to the AutoSales realm. Do not add an app-local email or subject allowlist.
3. For a new database, apply migrations 001 through 004 in order. Review `db/005_legacy_003_004_reconciliation.sql` for databases still on 001/002 before applying it.
4. Run `bun install --frozen-lockfile` and `bun run verify:deployment`.

Production OIDC registration and the `autosales.raymond-gray.org` callback are configured. See `docs/production-setup.md` for the current deployment details.

Local database integration tests require an isolated package with `@electric-sql/pglite` and `@electric-sql/pglite-socket` installed. Set `RG_FIXTURE_AUTH_PACKAGE` to its absolute package.json path and run `bun run test:fixtures`.
