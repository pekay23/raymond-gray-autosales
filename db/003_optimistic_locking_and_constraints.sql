-- Add version column for optimistic locking
ALTER TABLE receipts
  ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;

-- Add CHECK constraints for data integrity
DO $$
BEGIN
  -- Ensure receipt_number only exists when status is not draft
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'receipts_receipt_number_check'
  ) THEN
    ALTER TABLE receipts
      ADD CONSTRAINT receipts_receipt_number_check
      CHECK (
        (receipt_number IS NULL AND status = 'draft') OR
        (receipt_number IS NOT NULL AND status IN ('issued', 'paid'))
      );
  END IF;

  -- Ensure document_number only exists when status is not draft
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'receipts_document_number_check'
  ) THEN
    ALTER TABLE receipts
      ADD CONSTRAINT receipts_document_number_check
      CHECK (
        (document_number IS NULL AND status = 'draft') OR
        (document_number IS NOT NULL AND status IN ('issued', 'paid'))
      );
  END IF;

  -- Ensure issued_at only exists when status is not draft
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'receipts_issued_at_check'
  ) THEN
    ALTER TABLE receipts
      ADD CONSTRAINT receipts_issued_at_check
      CHECK (
        (issued_at IS NULL AND status = 'draft') OR
        (issued_at IS NOT NULL AND status IN ('issued', 'paid'))
      );
  END IF;

  -- Ensure issued_by_subject only exists when status is not draft
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'receipts_issued_by_subject_check'
  ) THEN
    ALTER TABLE receipts
      ADD CONSTRAINT receipts_issued_by_subject_check
      CHECK (
        (issued_by_subject IS NULL AND status = 'draft') OR
        (issued_by_subject IS NOT NULL AND status IN ('issued', 'paid'))
      );
  END IF;

  -- Ensure payment.amountPaid > 0 implies receipt_number exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'receipts_payment_receipt_check'
  ) THEN
    ALTER TABLE receipts
      ADD CONSTRAINT receipts_payment_receipt_check
      CHECK (
        (payment->>'amountPaid')::numeric <= 0 OR
        receipt_number IS NOT NULL
      );
  END IF;
END $$;

-- Create index for version column
CREATE INDEX IF NOT EXISTS receipts_version_idx ON receipts (version);

-- Create audit log table
CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  subject text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL, -- 'receipt', 'receipt_payment'
  entity_id uuid NOT NULL,
  old_data jsonb,
  new_data jsonb,
  ip_address inet,
  user_agent text
);

CREATE INDEX IF NOT EXISTS audit_log_created_at_idx ON audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_log_entity_idx ON audit_log (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_log_subject_idx ON audit_log (subject, created_at DESC);

-- Add RLS policies if needed (for future multi-tenant)
-- ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE receipt_payments ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;