"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { recalculateInvoice } from "@/lib/receipt-domain.mjs";

function assertDb() {
  if (!db) throw new Error("DATABASE_URL is not configured");
  return db;
}

const DOCUMENT_KINDS = ["consumable", "automobile_works"] as const;
const LINE_KINDS = ["part", "spare_part", "body_work", "spraying", "workmanship", "labor", "other"] as const;

const cents = (max: number, allowZero = true) => z.number().finite().max(max).refine((value) => value >= (allowZero ? 0 : 0.01) && Math.abs(value * 100 - Math.round(value * 100)) < 1e-7, "Enter an amount with no more than two decimal places.");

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
  documentKind: z.enum(DOCUMENT_KINDS).default("consumable"),
  documentDate: z.string().date(),
  dueDate: z.string().date().optional(),
  customer: z.object({ name: z.string().max(200), contact: z.string().max(120), email: z.string().max(254).email().or(z.literal("")), phone: z.string().max(80), address: z.string().max(500), deliveryAddress: z.string().max(500), vehicle: z.string().max(200), registration: z.string().max(80).optional(), orderRef: z.string().max(100), tin: z.string().max(80).optional() }),
  lines: z.array(line).max(12),
  delivery: z.object({ method: z.string().max(100), amount: cents(10_000_000) }),
  tax: cents(100_000_000).default(0),
  payment: z.object({ amountPaid: cents(100_000_000), method: z.string().max(80).optional(), reference: z.string().max(120).optional() }),
  notes: z.string().max(2000),
  salesRep: z.string().max(120).optional(),
});

// Backwards-compatible alias for callers using documentType casing.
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
  const data = payload.parse(normalizePayload(input));
  if (!data.lines.some((l) => l.description.trim())) throw new Error("Add at least one product description before saving.");
  // Type lock: cannot change document kind of an existing draft.
  if (data.id) {
    const existing = await assertDb().query("SELECT document_kind, status FROM receipts WHERE id=$1 AND created_by_subject=$2", [data.id, subject]);
    if (existing.rowCount) {
      if (existing.rows[0].status !== "draft") throw new Error("Issued invoices are locked. Create a new invoice for changes.");
      if (existing.rows[0].document_kind && existing.rows[0].document_kind !== data.documentKind) throw new Error("Document kind is locked after the first save. Create a new invoice to change type.");
    }
  }
  const { subtotal, total, balance } = recalculateInvoice(data.lines, data.delivery.amount, data.tax, data.payment.amountPaid);
  const values = [subject, data.documentKind, data.documentDate, data.dueDate ?? null, JSON.stringify(data.customer), JSON.stringify(data.lines), JSON.stringify(data.delivery), JSON.stringify(data.payment), data.notes, JSON.stringify({ subtotal, total, balance, tax: data.tax }), data.salesRep ?? null];
  const result = data.id
    ? await assertDb().query("UPDATE receipts SET updated_at=now(), document_kind=$2, document_date=$3, due_date=$4, customer=$5, lines=$6, delivery=$7, payment=$8, notes=$9, totals=$10, sales_rep=$11 WHERE id=$12 AND created_by_subject=$1 AND status='draft' RETURNING id", [subject, ...values.slice(1), data.id])
    : await assertDb().query("INSERT INTO receipts (created_by_subject,document_kind,document_date,due_date,customer,lines,delivery,payment,notes,totals,sales_rep) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id", values);
  if (!result.rowCount) throw new Error("Draft not found or access denied.");
  revalidatePath("/");
  return { id: result.rows[0].id };
}

export async function issueDraft(id: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  const client = await assertDb().connect();
  try {
    await client.query("BEGIN");
    const selected = await client.query("SELECT * FROM receipts WHERE id=$1 AND created_by_subject=$2 FOR UPDATE", [id, subject]);
    if (!selected.rowCount) throw new Error("Draft not found or access denied.");
    const row = selected.rows[0];
    if (row.status !== "draft") throw new Error("This invoice has already been issued.");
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
    // Persist recomputed totals.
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
    await client.query("UPDATE receipts SET status=$1, document_number=$2, receipt_number=$3, issued_at=now(), issued_by_subject=$4, updated_at=now() WHERE id=$5", [status, documentNumber, receiptNumber, subject, id]);
    if (receiptNumber && (payment.amountPaid ?? 0) > 0) await client.query("INSERT INTO receipt_payments (invoice_id,receipt_number,recorded_by_subject,amount,method,reference) VALUES ($1,$2,$3,$4,$5,$6)", [id, receiptNumber, subject, payment.amountPaid, payment.method, payment.reference ?? ""]);
    await client.query("COMMIT");
    revalidatePath("/");
    return { id, status, documentNumber, receiptNumber };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

export async function loadInvoice(id: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  const result = await assertDb().query("SELECT id, document_number, receipt_number, status, document_kind, document_date, due_date, customer, lines, delivery, payment, notes, totals, sales_rep FROM receipts WHERE id=$1 AND created_by_subject=$2", [id, subject]);
  if (!result.rowCount) throw new Error("Invoice not found or access denied.");
  return result.rows[0];
}

export async function recordPayment(id: string, amount: number, method: string, reference: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  const paymentInput = z.object({ amount: cents(100_000_000, false), method: z.string().min(1).max(80), reference: z.string().max(120) }).parse({ amount, method, reference });
  const client = await assertDb().connect();
  try {
    await client.query("BEGIN");
    const found = await client.query("SELECT status, totals, document_date FROM receipts WHERE id=$1 AND created_by_subject=$2 FOR UPDATE", [id, subject]);
    if (!found.rowCount) throw new Error("Invoice not found or access denied.");
    const totals = found.rows[0].totals as { total: number; balance: number; tax?: number };
    if (found.rows[0].status === "draft") throw new Error("Issue the invoice before recording a payment.");
    if (paymentInput.amount > Number(totals.balance)) throw new Error("Payment exceeds the remaining balance.");
    const sequence = await client.query<{ n: string }>("SELECT nextval('autosales_receipt_number_seq') AS n");
    const year = Number(String(found.rows[0].document_date).slice(0, 4)) || new Date().getUTCFullYear();
    const number = `RG-RCT-${year}-${sequence.rows[0].n.padStart(6, "0")}`;
    await client.query("INSERT INTO receipt_payments (invoice_id,receipt_number,recorded_by_subject,amount,method,reference) VALUES ($1,$2,$3,$4,$5,$6)", [id, number, subject, paymentInput.amount, paymentInput.method, paymentInput.reference]);
    const remaining = Math.round((Number(totals.balance) - paymentInput.amount + Number.EPSILON) * 100) / 100;
    const status = remaining <= 0 ? "paid" : "issued";
    await client.query("UPDATE receipts SET receipt_number=$1, status=$2, totals=jsonb_set(totals,'{balance}',$3::jsonb), payment=jsonb_set(payment,'{amountPaid}',to_jsonb(COALESCE((payment->>'amountPaid')::numeric,0)+$4::numeric)), updated_at=now() WHERE id=$5", [number, status, JSON.stringify(remaining), paymentInput.amount, id]);
    await client.query("COMMIT");
    revalidatePath("/");
    return { receiptNumber: number, balance: remaining, status };
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

export async function listPayments(id: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) return [];
  const result = await assertDb().query("SELECT p.receipt_number,p.received_at,p.amount,p.method,p.reference FROM receipt_payments p JOIN receipts r ON r.id=p.invoice_id WHERE p.invoice_id=$1 AND r.created_by_subject=$2 ORDER BY p.received_at DESC", [id, subject]);
  return result.rows;
}

function mapDraft(row: { id: string; created_at: Date; document_date: Date; customer: unknown; totals: unknown; document_number: string | null; receipt_number: string | null; status: string; document_kind: string | null }) {
  return { id: row.id, created_at: row.created_at, document_date: row.document_date instanceof Date ? row.document_date.toISOString().slice(0, 10) : String(row.document_date).slice(0, 10), customer: row.customer, totals: row.totals, document_number: row.document_number, receipt_number: row.receipt_number, status: row.status, document_kind: row.document_kind };
}

export async function listDrafts(kind?: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) return [];
  const params: string[] = [subject];
  let where = "WHERE created_by_subject=$1 AND status='draft'";
  if (kind && kind !== "all") { params.push(kind); where += ` AND document_kind=$${params.length}`; }
  const result = await assertDb().query(`SELECT id, created_at, document_date, customer, totals, document_number, receipt_number, status, document_kind FROM receipts ${where} ORDER BY created_at DESC LIMIT 50`, params);
  return result.rows.map(mapDraft);
}

export async function listIssued(kind?: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) return [];
  const params: string[] = [subject];
  let where = "WHERE created_by_subject=$1 AND status IN ('issued','paid')";
  if (kind && kind !== "all") { params.push(kind); where += ` AND document_kind=$${params.length}`; }
  const result = await assertDb().query(`SELECT id, created_at, document_date, customer, totals, document_number, receipt_number, status, document_kind FROM receipts ${where} ORDER BY created_at DESC LIMIT 50`, params);
  return result.rows.map(mapDraft);
}

export async function listReceipts(kind?: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) return [];
  const params: string[] = [subject];
  let where = "WHERE created_by_subject=$1 AND receipt_number IS NOT NULL";
  if (kind && kind !== "all") { params.push(kind); where += ` AND document_kind=$${params.length}`; }
  const result = await assertDb().query(`SELECT id, created_at, document_date, customer, totals, document_number, receipt_number, status, document_kind FROM receipts ${where} ORDER BY created_at DESC LIMIT 50`, params);
  return result.rows.map(mapDraft);
}