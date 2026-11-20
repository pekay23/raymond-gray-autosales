CREATE TABLE IF NOT EXISTS receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by_subject text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','issued','paid')),
  document_number text,
  receipt_number text,
  issued_at timestamptz,
  issued_by_subject text,
  document_date date NOT NULL,
  due_date date,
  customer jsonb NOT NULL DEFAULT '{}'::jsonb,
  lines jsonb NOT NULL DEFAULT '[]'::jsonb,
  delivery jsonb NOT NULL DEFAULT '{}'::jsonb,
  payment jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text NOT NULL DEFAULT '',
  totals jsonb NOT NULL DEFAULT '{}'::jsonb,
  sales_rep text
);
CREATE INDEX IF NOT EXISTS receipts_created_at_idx ON receipts (created_at DESC);
CREATE INDEX IF NOT EXISTS receipts_creator_idx ON receipts (created_by_subject, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS receipts_document_number_idx ON receipts (document_number) WHERE document_number IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS receipts_receipt_number_idx ON receipts (receipt_number) WHERE receipt_number IS NOT NULL;
CREATE SEQUENCE IF NOT EXISTS autosales_invoice_number_seq START WITH 1;
CREATE SEQUENCE IF NOT EXISTS autosales_receipt_number_seq START WITH 1;
CREATE TABLE IF NOT EXISTS receipt_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES receipts(id),
  receipt_number text NOT NULL UNIQUE,
  received_at timestamptz NOT NULL DEFAULT now(),
  recorded_by_subject text NOT NULL,
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  method text NOT NULL,
  reference text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS receipt_payments_invoice_idx ON receipt_payments (invoice_id, received_at DESC);
