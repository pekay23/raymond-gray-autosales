-- Add document_kind to receipts to distinguish consumable vs automobile-related invoices.
ALTER TABLE receipts
  ADD COLUMN IF NOT EXISTS document_kind text NOT NULL DEFAULT 'consumable';

-- Backfill any rows that predate the column (idempotent).
UPDATE receipts
   SET document_kind = 'consumable'
 WHERE document_kind IS NULL OR document_kind = '';

-- Constrain allowed values.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'receipts_document_kind_check'
  ) THEN
    ALTER TABLE receipts
      ADD CONSTRAINT receipts_document_kind_check
      CHECK (document_kind IN ('consumable', 'automobile_works'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS receipts_document_kind_idx ON receipts (document_kind);
