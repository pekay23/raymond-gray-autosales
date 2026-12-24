"use server";

import { auth } from "@/auth";
import { getDb } from "@/lib/db";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { recalculateInvoice } from "@/lib/receipt-domain.mjs";

function assertDb() {
  const db=getDb();
  if (!db) throw new Error("DATABASE_URL is not configured");
  return db;
}

// Rate limiting: simple in-memory store (use Redis in production)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60_000; // 1 minute
const RATE_LIMIT_MAX = 30; // 30 requests per minute per user

function checkRateLimit(subject: string): void {
  const now = Date.now();
  const record = rateLimitStore.get(subject);
  
  if (!record || now > record.resetAt) {
    rateLimitStore.set(subject, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return;
  }
  
  if (record.count >= RATE_LIMIT_MAX) {
    throw new Error("Rate limit exceeded. Please wait before making more requests.");
  }
  
  record.count++;
}

// Audit logging
async function logAudit(
  subject: string,
  action: string,
  entityType: string,
  entityId: string,
  oldData: unknown,
  newData: unknown,
  database: Pick<ReturnType<typeof assertDb>, "query"> = assertDb()
) {
  try {
    await database.query(
      `INSERT INTO audit_log (subject, action, entity_type, entity_id, old_data, new_data)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [subject, action, entityType, entityId, JSON.stringify(oldData), JSON.stringify(newData)]
    );
  } catch {
    // Non-blocking: audit failures shouldn't break the main operation
    console.error("Audit log failed:", { subject, action, entityType, entityId });
  }
}

const DOCUMENT_KINDS = ["consumable", "automobile_works"] as const;
const LINE_KINDS = ["part", "spare_part", "body_work", "spraying", "workmanship", "labor", "other"] as const;

const cents = (max: number, allowZero = true) => z.number().finite().max(max).refine(
  (value) => value >= (allowZero ? 0 : 0.01) && Math.abs(value * 100 - Math.round(value * 100)) < 1e-7,
  "Enter an amount with no more than two decimal places."
);

const line = z.object({
  sku: z.string().max(80).default(""),
  description: z.string().min(1).max(300),
  unit: z.string().max(24).default("Each"),
  quantity: z.number().positive().max(100_000).default(1),
  unitPrice: cents(100_000_000).default(0),
  lineKind: z.enum(LINE_KINDS).default("part"),
  hours: z.number().min(0).max(100_000).optional(),
  rate: cents(100_000_000).optional(),
  panel: z.string().max(120).optional(),
  paintCode: z.string().max(80).optional(),
  warranty: z.string().max(200).optional(),
});

const payload = z.object({
  id: z.string().uuid().optional(),
  version: z.number().int().positive().optional(), // For optimistic locking
  documentKind: z.enum(DOCUMENT_KINDS).default("consumable"),
  documentDate: z.string().date(),
  dueDate: z.string().date().optional(),
  customer: z.object({
    name: z.string().max(200),
    contact: z.string().max(120),
    email: z.string().max(254).email().or(z.literal("")),
    phone: z.string().max(80),
    address: z.string().max(500),
    deliveryAddress: z.string().max(500),
    vehicle: z.string().max(200),
    registration: z.string().max(80).optional(),
    orderRef: z.string().max(100),
    tin: z.string().max(80).optional(),
  }),
  lines: z.array(line).max(12),
  delivery: z.object({ method: z.string().max(100), amount: cents(10_000_000) }),
  tax: cents(100_000_000).default(0),
  payment: z.object({ amountPaid: cents(100_000_000), method: z.string().max(80).optional(), reference: z.string().max(120).optional() }),
  notes: z.string().max(2000),
  salesRep: z.string().max(120).optional(),
});

const normalizePayload = (input: unknown) => {
  if (input && typeof input === "object" && !Array.isArray(input)) {
    const obj = input as Record<string, unknown>;
    if (obj.documentType && !obj.documentKind) obj.documentKind = obj.documentType === "automobile" ? "automobile_works" : obj.documentType;
    if (obj.document_kind && !obj.documentKind) obj.documentKind = obj.document_kind;
  }
  return input;
};

export async function saveDraft(input: unknown) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  
  checkRateLimit(subject);
  
  const data = payload.parse(normalizePayload(input));
  if (!data.lines.some((l) => l.description.trim())) throw new Error("Add at least one product description before saving.");
  
  const { subtotal, total, balance } = recalculateInvoice(data.lines, data.delivery.amount, data.tax, data.payment.amountPaid);
  
  const values = [
    subject,
    data.documentKind,
    data.documentDate,
    data.dueDate ?? null,
    JSON.stringify(data.customer),
    JSON.stringify(data.lines),
    JSON.stringify(data.delivery),
    JSON.stringify(data.payment),
    data.notes,
    JSON.stringify({ subtotal, total, balance, tax: data.tax }),
    data.salesRep ?? null,
  ];
  
  let result;
  let oldData = null;
  
  if (data.id) {
    // Fetch existing for audit log
    const existing = await assertDb().query(
      "SELECT * FROM receipts WHERE id=$1 AND created_by_subject=$2",
      [data.id, subject]
    );
    if (existing.rowCount) oldData = existing.rows[0];
    
    // Optimistic locking: check version
    if (data.version === undefined) throw new Error("Reload the draft before saving; its version is required.");
    result = await assertDb().query(
      `UPDATE receipts
       SET updated_at=now(), document_kind=$2, document_date=$3, due_date=$4,
           customer=$5, lines=$6, delivery=$7, payment=$8, notes=$9, totals=$10, sales_rep=$11,
           version = version + 1
       WHERE id=$12 AND created_by_subject=$1 AND status='draft' AND version=$13
       RETURNING id,version`,
      [subject,...values.slice(1),data.id,data.version]
    );
    if(!result.rowCount)throw new Error("This draft was modified or access was denied. Please reload and try again.");
  } else {
    result = await assertDb().query(
      `INSERT INTO receipts (created_by_subject, document_kind, document_date, due_date, customer, lines, delivery, payment, notes, totals, sales_rep, version)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, 1)
       RETURNING id, version`,
      values
    );
  }
  
  if (!result.rowCount) throw new Error("Draft not found or access denied.");
  
  const newId = result.rows[0].id;
  const newVersion = result.rows[0].version;
  
  // Fetch new data for audit log
  const newData = await assertDb().query("SELECT * FROM receipts WHERE id=$1", [newId]);
  
  await logAudit(subject, data.id ? "UPDATE" : "CREATE", "receipt", newId, oldData, newData.rows[0] ?? null);
  
  revalidatePath("/");
  return { id: newId, version: newVersion };
}

export async function issueDraft(id: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  
  checkRateLimit(subject);
  
  const client = await assertDb().connect();
  let transactionOpen = false;
  try {
    await client.query("BEGIN");
    transactionOpen = true;
    
    const selected = await client.query("SELECT * FROM receipts WHERE id=$1 AND created_by_subject=$2 FOR UPDATE", [id, subject]);
    if (!selected.rowCount) throw new Error("Draft not found or access denied.");
    
    const row = selected.rows[0];
    if (row.status !== "draft") throw new Error("This invoice has already been issued.");
    
    const oldData = { ...row };
    
    const documentKind = row.document_kind || "consumable";
    if (!["consumable", "automobile_works"].includes(documentKind)) throw new Error("Invalid document kind.");
    
    const customer = row.customer as { name?: string; phone?: string };
    const lines = row.lines as Array<{ description?: string }>;
    if (!customer.name?.trim() || !lines.some((item) => item.description?.trim())) throw new Error("Add a customer and at least one product description before issuing.");
    if (documentKind === "automobile_works" && !customer.phone?.trim()) throw new Error("Customer phone is required for automobile-related invoices.");
    
    const totalsRaw = row.totals as { tax?: number };
    const delivery = row.delivery as { amount?: number; method?: string };
    const payment = row.payment as { amountPaid?: number; method?: string; reference?: string };
    const tax = Number(totalsRaw?.tax ?? 0);
    const computed = recalculateInvoice(lines, Number(delivery?.amount ?? 0), tax, Number(payment?.amountPaid ?? 0));
    
    if (computed.total <= 0) throw new Error("Invoice total must be greater than zero.");
    if ((payment.amountPaid ?? 0) > computed.total) throw new Error("Amount paid cannot exceed the invoice total.");
    if ((payment.amountPaid ?? 0) > 0 && !payment.method?.trim()) throw new Error("Choose a payment method before issuing a receipt.");
    
    await client.query("UPDATE receipts SET totals=$1 WHERE id=$2", [JSON.stringify({ subtotal: computed.subtotal, total: computed.total, balance: computed.balance, tax }), id]);
    
    const invoiceSeq = await client.query<{ n: string }>("SELECT nextval('autosales_invoice_number_seq') AS n");
    const year = Number(String(row.document_date).slice(0, 4)) || new Date().getUTCFullYear();
    const documentNumber = `RG-INV-${year}-${invoiceSeq.rows[0].n.padStart(6, "0")}`;
    
    let receiptNumber: string | null = null;
    if ((payment.amountPaid ?? 0) > 0) {
      const receiptSeq = await client.query<{ n: string }>("SELECT nextval('autosales_receipt_number_seq') AS n");
      receiptNumber = `RG-RCT-${year}-${receiptSeq.rows[0].n.padStart(6, "0")}`;
    }
    
    const status = computed.total > 0 && computed.balance <= 0 ? "paid" : "issued";
    
    await client.query(
      "UPDATE receipts SET status=$1, document_number=$2, receipt_number=$3, issued_at=now(), issued_by_subject=$4, updated_at=now(), version = version + 1 WHERE id=$5",
      [status, documentNumber, receiptNumber, subject, id]
    );
    
    if (receiptNumber && (payment.amountPaid ?? 0) > 0) {
      await client.query(
        "INSERT INTO receipt_payments (invoice_id, receipt_number, recorded_by_subject, amount, method, reference) VALUES ($1,$2,$3,$4,$5,$6)",
        [id, receiptNumber, subject, payment.amountPaid, payment.method, payment.reference ?? ""]
      );
    }
    
    // Fetch new data for audit log
    const newData = await client.query("SELECT * FROM receipts WHERE id=$1", [id]);
    await logAudit(subject, "ISSUE", "receipt", id, oldData, newData.rows[0] ?? null, client);
    await client.query("COMMIT");
    transactionOpen = false;
    
    revalidatePath("/");
    return { id, status, documentNumber, receiptNumber };
  } catch (error) {
    if (transactionOpen) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteDraft(id: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  checkRateLimit(subject);
  const result = await assertDb().query(
    `DELETE FROM receipts
     WHERE id=$1 AND created_by_subject=$2 AND status='draft'
     RETURNING id`,
    [id, subject]
  );
  if (!result.rowCount) throw new Error("Draft not found, already issued, or access was denied.");
  revalidatePath("/");
  return { id };
}

export async function loadInvoice(id: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  
  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) throw new Error("Invalid invoice ID format.");
  
  const result = await assertDb().query(
    "SELECT id, document_number, receipt_number, status, document_kind, to_char(document_date,'YYYY-MM-DD') AS document_date, to_char(due_date,'YYYY-MM-DD') AS due_date, customer, lines, delivery, payment, notes, totals, sales_rep, version FROM receipts WHERE id=$1 AND created_by_subject=$2",
    [id, subject]
  );
  if (!result.rowCount) throw new Error("Invoice not found or access denied.");
  return result.rows[0];
}

export async function recordPayment(id: string, amount: number, method: string, reference: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  
  checkRateLimit(subject);
  
  const paymentInput = z.object({ amount: cents(100_000_000, false), method: z.string().min(1).max(80), reference: z.string().max(120) }).parse({ amount, method, reference });
  
  const client = await assertDb().connect();
  let transactionOpen = false;
  try {
    await client.query("BEGIN");
    transactionOpen = true;
    
    const found = await client.query("SELECT status, totals, document_date FROM receipts WHERE id=$1 AND created_by_subject=$2 FOR UPDATE", [id, subject]);
    if (!found.rowCount) throw new Error("Invoice not found or access denied.");
    
    const oldData = { ...found.rows[0] };
    const totals = found.rows[0].totals as { total: number; balance: number; tax?: number };
    
    if (found.rows[0].status === "draft") throw new Error("Issue the invoice before recording a payment.");
    if (paymentInput.amount > Number(totals.balance)) throw new Error("Payment exceeds the remaining balance.");
    
    const sequence = await client.query<{ n: string }>("SELECT nextval('autosales_receipt_number_seq') AS n");
    const year = Number(String(found.rows[0].document_date).slice(0, 4)) || new Date().getUTCFullYear();
    const number = `RG-RCT-${year}-${sequence.rows[0].n.padStart(6, "0")}`;
    
    await client.query(
      "INSERT INTO receipt_payments (invoice_id, receipt_number, recorded_by_subject, amount, method, reference) VALUES ($1,$2,$3,$4,$5,$6)",
      [id, number, subject, paymentInput.amount, paymentInput.method, paymentInput.reference]
    );
    
    const remaining = Math.round((Number(totals.balance) - paymentInput.amount + Number.EPSILON) * 100) / 100;
    const status = remaining <= 0 ? "paid" : "issued";
    
    await client.query(
      "UPDATE receipts SET receipt_number=$1, status=$2, totals=jsonb_set(totals,'{balance}',$3::jsonb), payment=jsonb_set(payment,'{amountPaid}',to_jsonb(COALESCE((payment->>'amountPaid')::numeric,0)+$4::numeric)), updated_at=now(), version = version + 1 WHERE id=$5",
      [number, status, JSON.stringify(remaining), paymentInput.amount, id]
    );
    
    // Fetch new data for audit log
    const newData = await client.query("SELECT * FROM receipts WHERE id=$1", [id]);
    await logAudit(subject, "PAYMENT", "receipt", id, oldData, newData.rows[0] ?? null, client);
    await client.query("COMMIT");
    transactionOpen = false;
    
    revalidatePath("/");
    return { receiptNumber: number, balance: remaining, status };
  } catch (error) {
    if (transactionOpen) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function listPayments(id: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) return [];
  
  const result = await assertDb().query(
    "SELECT p.receipt_number,p.received_at,p.amount,p.method,p.reference FROM receipt_payments p JOIN receipts r ON r.id=p.invoice_id WHERE p.invoice_id=$1 AND r.created_by_subject=$2 ORDER BY p.received_at DESC",
    [id, subject]
  );
  return result.rows;
}

// Pagination support
export interface PaginationParams {
  cursor?: string; // ISO timestamp
  limit?: number;  // Max 100
}

export interface PaginatedResult<T> {
  items: T[];
  nextCursor?: string;
  hasMore: boolean;
}

function mapDraft(row: {
  id: string;
  created_at: Date;
  document_date: Date;
  customer: unknown;
  totals: unknown;
  document_number: string | null;
  receipt_number: string | null;
  status: string;
  document_kind: string | null;
  version: number;
}) {
  return {
    id: row.id,
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    document_date: row.document_date instanceof Date ? row.document_date.toISOString().slice(0, 10) : String(row.document_date).slice(0, 10),
    customer: row.customer,
    totals: row.totals,
    document_number: row.document_number,
    receipt_number: row.receipt_number,
    status: row.status,
    document_kind: row.document_kind,
    version: row.version,
  };
}

async function listWithPagination(
  subject: string,
  statusFilter: string,
  kind?: string,
  pagination?: PaginationParams
): Promise<PaginatedResult<ReturnType<typeof mapDraft>>> {
  const limit = Math.min(pagination?.limit ?? 50, 100);
  const params: (string | number)[] = [subject];
  let where = `WHERE created_by_subject=$1 AND ${statusFilter}`;
  let paramIndex = 2;
  
  if (kind && kind !== "all") {
    params.push(kind);
    where += ` AND document_kind=$${paramIndex++}`;
  }
  
  if (pagination?.cursor) {
    params.push(pagination.cursor);
    where += ` AND created_at < $${paramIndex++}`;
  }
  
  params.push(limit + 1); // Fetch one extra to check hasMore
  
  const query = `
    SELECT id, created_at, document_date, customer, totals, document_number, receipt_number, status, document_kind, version
    FROM receipts
    ${where}
    ORDER BY created_at DESC
    LIMIT $${paramIndex}
  `;
  
  const result = await assertDb().query(query, params);
  const items = result.rows.map(mapDraft);
  
  const hasMore = items.length > limit;
  const returnedItems = hasMore ? items.slice(0, limit) : items;
  const nextCursor = hasMore ? returnedItems[returnedItems.length - 1].created_at : undefined;
  
  return { items: returnedItems, nextCursor, hasMore };
}

export async function listDrafts(kind?: string, pagination?: PaginationParams) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) return { items: [], nextCursor: undefined, hasMore: false };
  return listWithPagination(subject, "status='draft'", kind, pagination);
}

export async function listIssued(kind?: string, pagination?: PaginationParams) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) return { items: [], nextCursor: undefined, hasMore: false };
  return listWithPagination(subject, "status IN ('issued','paid')", kind, pagination);
}

export async function listReceipts(kind?: string, pagination?: PaginationParams) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) return { items: [], nextCursor: undefined, hasMore: false };
  return listWithPagination(subject, "receipt_number IS NOT NULL", kind, pagination);
}
