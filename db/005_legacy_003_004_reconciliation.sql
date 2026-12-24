-- Operator-reviewed forward reconciliation for the verified 001/002-only AutoSales layout.
-- NEVER apply to another database. The invoking operator must verify exact Neon project,
-- endpoint, database, role, owner approval and backup before passing this SQL.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
SET LOCAL search_path=public;
LOCK TABLE public.receipts,public.receipt_payments IN ACCESS EXCLUSIVE MODE;
DO $$
BEGIN
 IF to_regclass('public.receipts') IS NULL OR to_regclass('public.receipt_payments') IS NULL
    OR to_regclass('public.autosales_invoice_number_seq') IS NULL OR to_regclass('public.autosales_receipt_number_seq') IS NULL
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='receipts' AND column_name='document_kind')
    OR EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='receipts' AND column_name='version')
    OR to_regclass('public.audit_log') IS NOT NULL
    OR EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.receipts'::regclass AND conname IN ('receipts_receipt_number_check','receipts_payment_receipt_check','receipts_document_number_check','receipts_issued_at_check','receipts_issued_by_subject_check'))
 THEN RAISE EXCEPTION 'Expected original legacy 001/002 production schema only'; END IF;
 IF EXISTS (SELECT 1 FROM public.receipts WHERE document_kind IS NULL OR document_kind NOT IN ('consumable','automobile_works'))
 THEN RAISE EXCEPTION 'Existing document-kind invariant violated'; END IF;
 IF EXISTS (SELECT 1 FROM public.receipts WHERE payment->>'amountPaid' IS NOT NULL AND payment->>'amountPaid' !~ '^-?[0-9]+(\.[0-9]+)?$')
 THEN RAISE EXCEPTION 'Existing payment amount is not numeric'; END IF;
 IF EXISTS (
  SELECT 1 FROM public.receipts WHERE
   NOT ((document_number IS NULL AND status='draft') OR (document_number IS NOT NULL AND status IN ('issued','paid')))
   OR NOT ((issued_at IS NULL AND status='draft') OR (issued_at IS NOT NULL AND status IN ('issued','paid')))
   OR NOT ((issued_by_subject IS NULL AND status='draft') OR (issued_by_subject IS NOT NULL AND status IN ('issued','paid')))
   OR COALESCE((payment->>'amountPaid')::numeric,0)<0
   OR NOT ((status='draft' AND receipt_number IS NULL)
     OR (status='issued' AND ((COALESCE((payment->>'amountPaid')::numeric,0)=0 AND receipt_number IS NULL)
      OR (COALESCE((payment->>'amountPaid')::numeric,0)>0 AND receipt_number IS NOT NULL)))
     OR (status='paid' AND COALESCE((payment->>'amountPaid')::numeric,0)>0 AND receipt_number IS NOT NULL))
 ) THEN RAISE EXCEPTION 'Existing receipt/payment state violates final invariant; no change applied'; END IF;
END $$;
ALTER TABLE public.receipts ADD COLUMN version integer NOT NULL DEFAULT 1;
ALTER TABLE public.receipts ADD CONSTRAINT receipts_document_number_check CHECK (
  (document_number IS NULL AND status='draft') OR (document_number IS NOT NULL AND status IN ('issued','paid'))
);
ALTER TABLE public.receipts ADD CONSTRAINT receipts_issued_at_check CHECK (
  (issued_at IS NULL AND status='draft') OR (issued_at IS NOT NULL AND status IN ('issued','paid'))
);
ALTER TABLE public.receipts ADD CONSTRAINT receipts_issued_by_subject_check CHECK (
  (issued_by_subject IS NULL AND status='draft') OR (issued_by_subject IS NOT NULL AND status IN ('issued','paid'))
);
ALTER TABLE public.receipts ADD CONSTRAINT receipts_receipt_number_check CHECK (
  (status='draft' AND receipt_number IS NULL) OR
  (status='issued' AND ((COALESCE((payment->>'amountPaid')::numeric,0)=0 AND receipt_number IS NULL)
    OR (COALESCE((payment->>'amountPaid')::numeric,0)>0 AND receipt_number IS NOT NULL))) OR
  (status='paid' AND COALESCE((payment->>'amountPaid')::numeric,0)>0 AND receipt_number IS NOT NULL)
);
ALTER TABLE public.receipts ADD CONSTRAINT receipts_payment_receipt_check CHECK (
  COALESCE((payment->>'amountPaid')::numeric,0)>=0 AND
  (status='draft' OR COALESCE((payment->>'amountPaid')::numeric,0)=0 OR receipt_number IS NOT NULL)
);
CREATE INDEX receipts_version_idx ON public.receipts (version);
CREATE TABLE public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  subject text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  old_data jsonb,
  new_data jsonb,
  ip_address inet,
  user_agent text
);
CREATE INDEX audit_log_created_at_idx ON public.audit_log (created_at DESC);
CREATE INDEX audit_log_entity_idx ON public.audit_log (entity_type, entity_id, created_at DESC);
CREATE INDEX audit_log_subject_idx ON public.audit_log (subject, created_at DESC);
-- Existing production application role must retain invoice/payment privileges unchanged.
-- Only the newly created audit table is narrowed to append/read, never UPDATE/DELETE.
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='autosales_app') THEN
  GRANT SELECT, INSERT ON public.audit_log TO autosales_app;
  REVOKE UPDATE, DELETE, TRUNCATE ON public.audit_log FROM autosales_app;
  IF NOT has_table_privilege('autosales_app','public.audit_log','SELECT') OR NOT has_table_privilege('autosales_app','public.audit_log','INSERT')
    OR has_table_privilege('autosales_app','public.audit_log','UPDATE') OR has_table_privilege('autosales_app','public.audit_log','DELETE')
    OR has_table_privilege('autosales_app','public.audit_log','TRUNCATE') THEN
      RAISE EXCEPTION 'New audit_log cannot be append-only for application role';
  END IF;
 END IF;
END $$;
-- No invoice/payment edits, sequence reset, or audit fabrication. New version defaults to 1.
COMMIT;
