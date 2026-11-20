# Raymond Gray Auto Sales

Internal invoice workspace for Raymond Gray automotive parts sales. Sign-in uses the shared Raymond Gray Auth OIDC service; Auth grants access through the AutoSales realm. The app keeps its own server-side session and Neon Postgres stores saved draft invoices.

## Current operating status

The workspace generates sequentially numbered sales invoices and payment receipts, records amounts paid, supports printing to PDF, and exports invoice data to CSV and Excel-compatible `.xls`. Accra delivery defaults to GHS 100 and becomes free above GHS 1,000; other delivery is entered as a quote. Tax is optional and entered as an amount. These defaults follow the supplied workbook.

## Local setup

1. Copy `.env.example` to `.env.local` and fill in the OIDC client and Neon connection settings.
2. Ask an Auth administrator to invite the account to the AutoSales realm. Do not add an app-local email or subject allowlist.
3. Apply `db/001_receipts.sql` to the AutoSales Neon database.
4. Run `npm ci`, `npm test`, `npm run lint`, and `npm run build`.

Production OIDC registration and the `autosales.raymond-gray.org` callback are configured. See `docs/production-setup.md` for the current deployment details.
