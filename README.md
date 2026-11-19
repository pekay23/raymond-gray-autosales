# Raymond Gray Auto Sales

Internal invoice workspace for Raymond Gray automotive parts sales. The app uses the shared Raymond Gray OIDC issuer, a locally approved subject allowlist, and Neon Postgres for saved draft invoices.

## Current operating status

The workspace generates sequentially numbered sales invoices and payment receipts, records amounts paid, supports printing to PDF, and exports invoice data to CSV and Excel-compatible `.xls`. Accra delivery defaults to GHS 100 and becomes free above GHS 1,000; other delivery is entered as a quote. Tax is optional and entered as an amount. These defaults follow the supplied workbook.

## Local setup

1. Copy `.env.example` to `.env.local` and fill in the OIDC client and Neon connection settings.
2. Add approved immutable OIDC `sub` values to `AUTOSALES_ALLOWED_SUBJECTS`. Do not use email as the access key.
3. Apply `db/001_receipts.sql` to the AutoSales Neon database.
4. Run `npm ci`, `npm test`, `npm run lint`, and `npm run build`.

Production requires an exact confidential OIDC callback and post-logout registration for this app. The provider client is not registered yet; see `docs/production-setup.md`.
