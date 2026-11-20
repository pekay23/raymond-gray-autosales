"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { calculateTotals } from "@/lib/receipt-domain.mjs";

const cents = (max: number, allowZero = true) => z.number().finite().max(max).refine((value) => value >= (allowZero ? 0 : 0.01) && Math.abs(value * 100 - Math.round(value * 100)) < 1e-7, "Enter an amount with no more than two decimal places.");
const line = z.object({ sku: z.string().max(80), description: z.string().min(1).max(300), unit: z.string().max(24), quantity: z.number().positive().max(100_000), unitPrice: cents(100_000_000) });
const payload = z.object({
  id: z.string().uuid().optional(), documentDate: z.string().date(), dueDate: z.string().date().optional(),
  customer: z.object({ name: z.string().max(200), contact: z.string().max(120), email: z.string().max(254).email().or(z.literal("")), phone: z.string().max(80), address: z.string().max(500), deliveryAddress: z.string().max(500), vehicle: z.string().max(200), registration: z.string().max(80).optional(), orderRef: z.string().max(100), tin: z.string().max(80).optional() }),
  lines: z.array(line).max(12), delivery: z.object({ method: z.string().max(100), amount: cents(10_000_000) }), tax: cents(100_000_000).default(0),
  payment: z.object({ amountPaid: cents(100_000_000), method: z.string().max(80).optional(), reference: z.string().max(120).optional() }), notes: z.string().max(2000), salesRep: z.string().max(120).optional(),
});

export async function saveDraft(input: unknown) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  const data = payload.parse(input);
  const calculated = calculateTotals(data.lines, data.delivery.amount + data.tax, data.payment.amountPaid);
  const { subtotal, total, balance } = calculated;
  const values = [subject, data.documentDate, data.dueDate ?? null, JSON.stringify(data.customer), JSON.stringify(data.lines), JSON.stringify(data.delivery), JSON.stringify(data.payment), data.notes, JSON.stringify({ subtotal, total, balance, tax: data.tax }), data.salesRep ?? null];
  const result = data.id
    ? await db.query("UPDATE receipts SET updated_at=now(), document_date=$2, due_date=$3, customer=$4, lines=$5, delivery=$6, payment=$7, notes=$8, totals=$9, sales_rep=$10 WHERE id=$11 AND created_by_subject=$1 AND status='draft' RETURNING id", [...values, data.id])
    : await db.query("INSERT INTO receipts (created_by_subject,document_date,due_date,customer,lines,delivery,payment,notes,totals,sales_rep) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id", values);
  if (!result.rowCount) throw new Error("Draft not found or access denied.");
  revalidatePath("/");
  return { id: result.rows[0].id };
}

export async function issueDraft(id: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const selected = await client.query("SELECT * FROM receipts WHERE id=$1 AND created_by_subject=$2 FOR UPDATE", [id, subject]);
    if (!selected.rowCount) throw new Error("Draft not found or access denied.");
    const row = selected.rows[0];
    if (row.status !== "draft") throw new Error("This invoice has already been issued.");
    const customer = row.customer as { name?: string };
    const lines = row.lines as Array<{ description?: string }>;
    if (!customer.name?.trim() || !lines.some((item) => item.description?.trim())) throw new Error("Add a customer and at least one product description before issuing.");
    const invoiceSeq = await client.query<{ n: string }>("SELECT nextval('autosales_invoice_number_seq') AS n");
    const year = Number(String(row.document_date).slice(0,4)) || new Date().getUTCFullYear();
    const documentNumber = `RG-INV-${year}-${invoiceSeq.rows[0].n.padStart(6,"0")}`;
    const totals = row.totals as { total: number; balance: number };
    const payment = row.payment as { amountPaid?: number; method?: string; reference?: string };
    if (Number(totals.total) <= 0) throw new Error("Invoice total must be greater than zero.");
    if ((payment.amountPaid ?? 0) > Number(totals.total)) throw new Error("Amount paid cannot exceed the invoice total.");
    if ((payment.amountPaid ?? 0) > 0 && !payment.method?.trim()) throw new Error("Choose a payment method before issuing a receipt.");
    let receiptNumber: string | null = null;
    if ((payment.amountPaid ?? 0) > 0) {
      const receiptSeq = await client.query<{ n: string }>("SELECT nextval('autosales_receipt_number_seq') AS n");
      receiptNumber = `RG-RCT-${year}-${receiptSeq.rows[0].n.padStart(6,"0")}`;
    }
    const status = totals.total > 0 && totals.balance <= 0 ? "paid" : "issued";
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
  const result = await db.query("SELECT id, document_number, receipt_number, status, document_date, due_date, customer, lines, delivery, payment, notes, totals, sales_rep FROM receipts WHERE id=$1 AND created_by_subject=$2", [id, subject]);
  if (!result.rowCount) throw new Error("Invoice not found or access denied.");
  return result.rows[0];
}

export async function recordPayment(id: string, amount: number, method: string, reference: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");
  const paymentInput = z.object({ amount:cents(100_000_000,false), method:z.string().min(1).max(80), reference:z.string().max(120) }).parse({amount,method,reference});
  const client=await db.connect();
  try {
    await client.query("BEGIN");
    const found=await client.query("SELECT status, totals, document_date FROM receipts WHERE id=$1 AND created_by_subject=$2 FOR UPDATE",[id,subject]);
    if(!found.rowCount) throw new Error("Invoice not found or access denied.");
    const totals=found.rows[0].totals as {total:number;balance:number};
    if(found.rows[0].status==="draft") throw new Error("Issue the invoice before recording a payment.");
    if(paymentInput.amount>Number(totals.balance)) throw new Error("Payment exceeds the remaining balance.");
    const sequence=await client.query<{n:string}>("SELECT nextval('autosales_receipt_number_seq') AS n");
    const year=Number(String(found.rows[0].document_date).slice(0,4))||new Date().getUTCFullYear();
    const number=`RG-RCT-${year}-${sequence.rows[0].n.padStart(6,"0")}`;
    await client.query("INSERT INTO receipt_payments (invoice_id,receipt_number,recorded_by_subject,amount,method,reference) VALUES ($1,$2,$3,$4,$5,$6)",[id,number,subject,paymentInput.amount,paymentInput.method,paymentInput.reference]);
    const remaining=Math.round((Number(totals.balance)-paymentInput.amount+Number.EPSILON)*100)/100;
    const status=remaining<=0?"paid":"issued";
    await client.query("UPDATE receipts SET receipt_number=$1, status=$2, totals=jsonb_set(totals,'{balance}',$3::jsonb), payment=jsonb_set(payment,'{amountPaid}',to_jsonb(COALESCE((payment->>'amountPaid')::numeric,0)+$4::numeric)), updated_at=now() WHERE id=$5",[number,status,JSON.stringify(remaining),paymentInput.amount,id]);
    await client.query("COMMIT");
    revalidatePath("/");
    return {receiptNumber:number, balance:remaining, status};
  } catch(error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

export async function listPayments(id: string) {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) return [];
  const result=await db.query("SELECT p.receipt_number,p.received_at,p.amount,p.method,p.reference FROM receipt_payments p JOIN receipts r ON r.id=p.invoice_id WHERE p.invoice_id=$1 AND r.created_by_subject=$2 ORDER BY p.received_at DESC",[id,subject]);
  return result.rows;
}

export async function listDrafts() {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) return [];
  const result = await db.query("SELECT id, created_at, document_date, customer, totals, document_number, receipt_number, status FROM receipts WHERE created_by_subject=$1 ORDER BY created_at DESC LIMIT 50", [subject]);
  return result.rows;
}