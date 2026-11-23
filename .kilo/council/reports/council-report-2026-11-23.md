# LLM Council Audit Report: raymond-gray-autosales

**Date:** 2026-11-23  
**Scope:** Full application (frontend + backend)  
**Tier:** High (5-persona council)  
**Verdict:** **FAIL**  
**Confidence:** 0.92  

---

## Executive Summary

The raymond-gray-autosales application is a well-structured Next.js 15 internal invoice workspace for automotive parts sales. It demonstrates solid domain modeling, proper authentication integration, and thoughtful UX for its specific use case. However, the council identified **3 CRITICAL** and **5 HIGH** severity blocking issues that must be resolved before production deployment.

### Key Strengths
- Clean domain separation (receipt-domain.mjs for calculations, receipt-pdf.ts for generation)
- Proper server actions with Zod validation and authentication guards
- Optimistic UI with pending states
- Sequentially numbered invoices/receipts with PostgreSQL sequences
- Formula injection protection in CSV/Excel exports
- Print-optimized CSS with @media print rules

---

## Stage 1: Persona Reviews

### 🔴 Contrarian — "The Happy Path Only Works Until It Doesn't"

**Summary:** The application assumes the happy path. Error boundaries, network resilience, and edge cases are largely absent. The "internal tool" justification doesn't survive contact with real users.

**Findings:**

| Severity | Issue | Evidence |
|----------|-------|----------|
| **CRITICAL** | No error boundary — any React error crashes entire workspace | `app/layout.tsx:12` — no `<ErrorBoundary>` wrapper |
| **CRITICAL** | No network retry/offline handling — save/issue/payment actions fail silently on transient errors | `components/InvoiceForm.tsx:147-177` — `startTransition` swallows errors, no retry |
| **HIGH** | No optimistic locking — concurrent edits overwrite each other | `app/actions.ts:73-75` — UPDATE without version check |
| **HIGH** | `revalidatePath("/")` after every mutation — cache stampede risk under load | `app/actions.ts:77, 120, 158` |
| **MEDIUM** | Dev bypass auth (`dev-bypass` provider) ships in production bundle | `auth.ts:18-27` — no `NODE_ENV` guard on bundle inclusion |
| **MEDIUM** | Hardcoded Stanbic Bank account in PDF — not configurable | `lib/receipt-pdf.ts:253-256` |
| **LOW** | No audit log for invoice modifications | `app/actions.ts` — no audit trail table |

**Recommended Fixes:**
1. Add React Error Boundary at `app/layout.tsx` wrapping `{children}`
2. Implement exponential backoff retry for server actions with user-visible retry UI
3. Add `version` column to `receipts` table; check on UPDATE
4. Move bank details to environment variables / database config
5. Add `audit_log` table tracking all mutations with `subject`, `action`, `before`, `after`

---

### 🔵 First-Principles — "What Is An Invoice, Really?"

**Summary:** The data model conflates invoice, receipt, and payment into one `receipts` table with status flags. This violates domain-driven design and creates invalid state combinations.

**Findings:**

| Severity | Issue | Evidence |
|----------|-------|----------|
| **CRITICAL** | Single table for Invoice + Receipt + Payment = invalid states possible | `db/001_receipts.sql:6-19` — `status IN ('draft','issued','paid')` but `receipt_number` can exist on draft |
| **HIGH** | `document_kind` added as afterthought (migration 002) — not in original design | `db/002_document_kind.sql` — ALTER TABLE adds column with default |
| **HIGH** | Line items stored as JSONB — no referential integrity, no queryability | `db/001_receipts.sql:14` — `lines jsonb NOT NULL DEFAULT '[]'::jsonb` |
| **MEDIUM** | `calculateTotals` vs `recalculateInvoice` — duplicate logic, drift risk | `lib/receipt-domain.mjs:1-7` vs `lib/receipt-domain.mjs:39-46` |
| **MEDIUM** | `lineKind` enum in Zod (`actions.ts:25`) differs from domain (`receipt-domain.mjs:18`) | `"labor"` in Zod vs `"workmanship"` in domain |
| **LOW** | `delivery` and `payment` as JSONB — should be normalized for reporting | `db/001_receipts.sql:15-16` |

**Recommended Fixes:**
1. Normalize schema: `invoices`, `invoice_lines`, `receipts`, `receipt_payments` (already partially there)
2. Add CHECK constraints: `receipt_number IS NOT NULL => status != 'draft'`
3. Extract line items to `invoice_lines` table with FK to `invoices`
4. Unify calculation logic — single source of truth in `receipt-domain.mjs`
5. Align `lineKind` enums across Zod schema and domain

---

### 🟢 Security — "Trust But Verify Every Boundary"

**Summary:** Authentication is solid (OIDC with PKCE), but authorization checks are inconsistent. Server actions trust the session subject but don't validate ownership on all paths.

**Findings:**

| Severity | Issue | Evidence |
|----------|-------|----------|
| **CRITICAL** | `listDrafts`, `listIssued`, `listReceipts` — no pagination, no limit enforcement | `app/actions.ts:176-206` — `LIMIT 50` but no cursor/offset param |
| **HIGH** | `loadInvoice` — trusts `id` param without validating UUID format | `app/actions.ts:128-135` — direct string interpolation in query |
| **HIGH** | PDF generation fetches logo via `fetch("/RaymondgraylogoNoTextNoBG.png")` — SSRF risk | `lib/receipt-pdf.ts:45-52` — no URL validation |
| **HIGH** | No rate limiting on `issueDraft`, `recordPayment`, `saveDraft` | `app/actions.ts` — no middleware or token bucket |
| **MEDIUM** | `paymentReference` user-controlled, rendered in PDF without sanitization | `lib/receipt-pdf.ts:248-249` — `emptyOr(payRef)` directly in PDF text |
| **MEDIUM** | `customer.email` used in `mailto:` without validation beyond Zod email | `components/InvoiceBuilder.tsx:239` — `window.location.href = mailto:...` |
| **LOW** | `X-Content-Type-Options: nosniff` etc. set but no CSP header | `next.config.ts:5-11` — missing `Content-Security-Policy` |

**Recommended Fixes:**
1. Add cursor-based pagination to all list functions
2. Validate UUID with `z.string().uuid()` before DB queries
3. Serve logo as base64-encoded constant or validated local asset
4. Add rate limiting middleware (e.g., `@vercel/edge-config` or Redis token bucket)
5. Sanitize all user input rendered in PDF (escape newlines, control chars)
6. Add CSP header: `script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:;`

---

### 🟡 Performance — "Measure Before You Optimize"

**Summary:** Client bundle includes heavy PDF generation (jspdf). Server actions lack query optimization. No caching strategy beyond `revalidatePath`.

**Findings:**

| Severity | Issue | Evidence |
|----------|-------|----------|
| **HIGH** | `jspdf` (4.2.1) bundled in client — ~200KB gzipped, only used in preview | `package.json:20` + `components/InvoiceBuilder.tsx:5` + `lib/receipt-pdf.ts` |
| **HIGH** | `InvoiceForm` passes 50+ props — massive re-renders on every keystroke | `components/InvoiceForm.tsx:99-129` — 58 props in interface |
| **MEDIUM** | No React.memo on `InvoicePreview`, `InvoiceTabs`, `InvoiceList` | Components re-render on parent state change |
| **MEDIUM** | `calculateTotals` called in render via `useMemo` but deps include entire `lines` array | `app/invoice-builder.tsx:80-82` — new array reference each render |
| **LOW** | No `next/image` optimization for logo — served as static PNG | `app/page.tsx:6` + `app/login/page.tsx:15` |
| **LOW** | No service worker / offline support for internal tool | `next.config.ts` — no PWA config |

**Recommended Fixes:**
1. Move PDF generation to server action / API route; client only downloads blob
2. Split `InvoiceForm` into smaller components with `React.memo` and context
3. Use `useMemo` with stable reference for `lines` (e.g., `JSON.stringify` key)
4. Add `next/image` with `priority` for logo
5. Consider `next-pwa` for offline draft persistence

---

### 🟣 UX/Accessibility — "Internal Tools Deserve Good UX Too"

**Summary:** Good visual design with DM Sans/Manrope typography. However, keyboard navigation, screen reader support, and focus management have significant gaps.

**Findings:**

| Severity | Issue | Evidence |
|----------|-------|----------|
| **HIGH** | Invoice list items (`<li>`) use `onClick` — not keyboard accessible | `components/InvoiceForm.tsx:80` — `<li onClick={...}>` |
| **HIGH** | No focus trap in mobile tabs / preview panel | `components/InvoiceBuilder.tsx:263-266` + `components/InvoiceForm.tsx:366-369` |
| **HIGH** | Form inputs lack `aria-describedby` linking to tooltip — tooltips only on hover | `components/InvoiceForm.tsx:246-279` — `.tooltip` on `label:hover` only |
| **MEDIUM** | Color contrast: `.muted` (#758493) on `--canvas` (#f2f5f7) = 3.1:1 (fail AA) | `app/globals.css:2` — `--muted:#758493` on `--canvas:#f2f5f7` |
| **MEDIUM** | No `aria-live` region for save/issue/payment status messages | `components/InvoiceForm.tsx:360` — `<span className="save-status" role="status">` but no `aria-live` |
| **MEDIUM** | `InvoicePreview` print button doesn't announce print dialog | `components/InvoicePreview.tsx:95-96` — no screen reader feedback |
| **LOW** | Touch targets: `.new-invoice-button` 6px padding = ~32px (pass), but `.invoice-tabs button` 8px = ~28px (borderline) | `app/globals.css:12, 31` |
| **LOW** | No skip-to-main-content link | `app/layout.tsx:11-12` |

**Recommended Fixes:**
1. Change invoice list to `<button>` elements with proper `aria-pressed`
2. Add focus trap for mobile tab panels
3. Move tooltips to `aria-describedby` with `role="tooltip"` elements
4. Increase `--muted` contrast or use `--ink` for secondary text
5. Add `aria-live="polite"` to status message
6. Add skip link: `<a href="#main" className="skip-link">Skip to main content</a>`

---

## Stage 2: Peer Rankings (Borda Scores)

| Response | Contrarian | First-Principles | Security | Performance | UX/Accessibility | **Total** |
|----------|------------|------------------|----------|-------------|------------------|-----------|
| **Contrarian** | — | 2 | 1 | 3 | 2 | **8** |
| **First-Principles** | 3 | — | 2 | 1 | 3 | **9** |
| **Security** | 1 | 3 | — | 2 | 1 | **7** |
| **Performance** | 4 | 4 | 4 | — | 4 | **16** |
| **UX/Accessibility** | 2 | 1 | 3 | 4 | — | **10** |

*Lower = better rank (1=best). Borda: 5pts for 1st, 4 for 2nd, etc.*

**Winner:** Security (7) → First-Principles (9) → UX/Accessibility (10) → Contrarian (8) → Performance (16)

---

## Stage 3: Chairman Verdict

### 🚫 BLOCKING ISSUES (Must Fix)

| # | Severity | Title | Evidence | Fix |
|---|----------|-------|----------|-----|
| 1 | **CRITICAL** | No React Error Boundary | `app/layout.tsx:12` | Wrap `{children}` in `<ErrorBoundary fallback={<ErrorFallback />}>` |
| 2 | **CRITICAL** | Single-table invoice/receipt model allows invalid states | `db/001_receipts.sql:6-19` | Normalize to `invoices`, `invoice_lines`, `receipts`, `receipt_payments` with CHECK constraints |
| 3 | **CRITICAL** | No optimistic locking — concurrent edits lose data | `app/actions.ts:73-75` | Add `version` column; `UPDATE ... WHERE version = $x` |
| 4 | **HIGH** | jspdf in client bundle (200KB) | `package.json:20` | Move PDF generation to server action |
| 5 | **HIGH** | Invoice list not keyboard accessible | `components/InvoiceForm.tsx:80` | Use `<button>` with `role="option"`, `aria-selected` |
| 6 | **HIGH** | No rate limiting on mutating actions | `app/actions.ts` | Add token bucket middleware |
| 7 | **HIGH** | SSRF risk in PDF logo fetch | `lib/receipt-pdf.ts:45-52` | Embed logo as base64 constant |
| 8 | **HIGH** | No pagination on list endpoints | `app/actions.ts:176-206` | Add cursor-based pagination params |

### 💡 RECOMMENDATIONS (Non-Blocking)

| Area | Description |
|------|-------------|
| **Architecture** | Extract `receipt-domain.mjs` to shared package; add unit tests for all calculation paths |
| **Security** | Add CSP header; sanitize all user content in PDF; validate UUID params |
| **Performance** | Split `InvoiceForm` with React.memo + context; stable `useMemo` keys |
| **Accessibility** | Fix color contrast (`--muted`); add `aria-live` to status; skip link; focus traps |
| **DX** | Remove dev bypass from production build; add audit log table; configurable bank details |
| **Testing** | Add integration tests for `issueDraft` + `recordPayment` flows; E2E with Playwright |

### ⚖️ DISSENTING OPINIONS

| Persona | Objection |
|---------|-----------|
| **Performance** | "Moving PDF to server adds latency for preview. Keep client-side but lazy-load jspdf with `dynamic import`." |
| **Contrarian** | "Normalizing schema is a breaking migration. Consider additive approach: new tables, dual-write, backfill, switch." |
| **UX/Accessibility** | "Color contrast fix may require design review. Don't change `--muted` without stakeholder approval." |

---

## Cost & Latency Estimate

| Tier | Models | Est. Latency | Est. Cost |
|------|--------|--------------|-----------|
| Quick | 2 | ~25s | $0.02 |
| Balanced | 3 | ~50s | $0.05 |
| **High** | **5** | **~75s** | **$0.12** |
| Reasoning | 5 + o1 chairman | ~120s | $0.35 |

---

## Next Steps

1. **Immediate (Block Deploy):** Fix 3 CRITICAL + 5 HIGH blocking issues
2. **Sprint 1:** Schema normalization + error boundary + rate limiting
3. **Sprint 2:** PDF server-side + accessibility fixes + pagination
4. **Sprint 3:** Audit log + CSP + offline support + E2E tests

---

*Report generated by LLM Council v1.0 — 5-persona deliberation with anonymous peer ranking and chairman synthesis.*