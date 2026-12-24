-- An issued but unpaid invoice does not have a receipt yet; draft payment
-- values are provisional until issueDraft allocates the actual receipt.
-- Keep zero-payment invoices, payment-bearing invoices and paid invoices distinct.
BEGIN;
ALTER TABLE receipts DROP CONSTRAINT IF EXISTS receipts_receipt_number_check;
ALTER TABLE receipts DROP CONSTRAINT IF EXISTS receipts_payment_receipt_check;
ALTER TABLE receipts ADD CONSTRAINT receipts_receipt_number_check CHECK (
  (status = 'draft' AND receipt_number IS NULL) OR
  (status = 'issued' AND (
    (COALESCE((payment->>'amountPaid')::numeric,0)=0 AND receipt_number IS NULL) OR
    (COALESCE((payment->>'amountPaid')::numeric,0)>0 AND receipt_number IS NOT NULL)
  )) OR
  (status = 'paid' AND COALESCE((payment->>'amountPaid')::numeric,0)>0 AND receipt_number IS NOT NULL)
);
ALTER TABLE receipts ADD CONSTRAINT receipts_payment_receipt_check CHECK (
  COALESCE((payment->>'amountPaid')::numeric,0)>=0 AND
  (status='draft' OR COALESCE((payment->>'amountPaid')::numeric,0)=0 OR receipt_number IS NOT NULL)
);
COMMIT;
