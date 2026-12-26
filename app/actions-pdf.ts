"use server";

import { auth } from "@/auth";
import { getDb } from "@/lib/db";
import { createReceiptPdf, type ReceiptPdfData } from "@/lib/receipt-pdf";
import { getLogoDataUrl } from "@/lib/logo-server";
import { loadServerPdfFont } from "@/lib/pdf-fonts-server";

function assertDb() {
  const db=getDb();
  if (!db) throw new Error("DATABASE_URL is not configured");
  return db;
}

export async function generateReceiptPdf(invoiceId: string): Promise<{ blob: Buffer; filename: string }> {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");

  // Fetch invoice data
  const result = await assertDb().query(
    `SELECT id, document_number, receipt_number, status, document_kind, document_date, due_date, 
            customer, lines, delivery, payment, notes, totals, sales_rep
     FROM receipts WHERE id=$1 AND created_by_subject=$2`,
    [invoiceId, subject]
  );
  
  if (!result.rowCount) throw new Error("Invoice not found or access denied.");
  
  const row = result.rows[0];
  
  const logoDataUrl = await getLogoDataUrl();
  
  // Build PDF data
  const pdfData: ReceiptPdfData = {
    type: row.receipt_number ? "receipt" : "invoice",
    documentKind: row.document_kind === "automobile_works" ? "automobile_works" : "consumable",
    number: row.document_number ?? "",
    receiptNumber: row.receipt_number ?? "",
    date: String(row.document_date).slice(0, 10),
    dueDate: row.due_date ? String(row.due_date).slice(0, 10) : undefined,
    customer: row.customer as ReceiptPdfData["customer"],
    lines: (row.lines as ReceiptPdfData["lines"]).map(l => ({
      sku: l.sku ?? "",
      description: l.description ?? "",
      unit: l.unit ?? "Each",
      quantity: Number(l.quantity ?? 0),
      unitPrice: Number(l.unitPrice ?? 0),
      lineKind: l.lineKind,
    })),
    delivery: row.delivery as ReceiptPdfData["delivery"],
    tax: Number((row.totals as { tax?: number })?.tax ?? 0),
    subtotal: Number((row.totals as { subtotal?: number })?.subtotal ?? 0),
    total: Number((row.totals as { total?: number })?.total ?? 0),
    paid: Number((row.payment as { amountPaid?: number })?.amountPaid ?? 0),
    balance: Number((row.totals as { balance?: number })?.balance ?? 0),
    notes: row.notes ?? "",
    status: row.status,
    paymentMethod: (row.payment as { method?: string })?.method ?? "Bank transfer",
    paymentReference: (row.payment as { reference?: string })?.reference ?? "",
    salesRep: row.sales_rep ?? undefined,
    payments: [], // Will be fetched separately if needed
    logoDataUrl,
  };
  
  // Fetch payments for receipt
  if (pdfData.type === "receipt") {
    const paymentsResult = await assertDb().query(
      "SELECT receipt_number, received_at, amount, method, reference FROM receipt_payments WHERE invoice_id=$1 ORDER BY received_at DESC",
      [invoiceId]
    );
    pdfData.payments = paymentsResult.rows as ReceiptPdfData["payments"];
    pdfData.logoDataUrl = logoDataUrl;
  }
  
  const blob = await createReceiptPdf(pdfData, loadServerPdfFont);
  const buffer = Buffer.from(await blob.arrayBuffer());
  
  const stem = (pdfData.receiptNumber || pdfData.number || `receipt-${pdfData.date}`).replace(/[^A-Za-z0-9-]/g, "");
  const filename = `${stem}.pdf`;
  
  return { blob: buffer, filename };
}

export async function generateInvoicePdf(invoiceId: string): Promise<{ blob: Buffer; filename: string }> {
  const session = await auth();
  const subject = (session as typeof session & { subject?: string } | null)?.subject;
  if (!subject) throw new Error("Sign in with an approved AutoSales account to continue.");

  const result = await assertDb().query(
    `SELECT id, document_number, receipt_number, status, document_kind, document_date, due_date, 
            customer, lines, delivery, payment, notes, totals, sales_rep
     FROM receipts WHERE id=$1 AND created_by_subject=$2`,
    [invoiceId, subject]
  );
  
  if (!result.rowCount) throw new Error("Invoice not found or access denied.");
  
  const row = result.rows[0];
  
  const logoDataUrl = await getLogoDataUrl();
  
  const pdfData: ReceiptPdfData = {
    type: "invoice",
    documentKind: row.document_kind === "automobile_works" ? "automobile_works" : "consumable",
    number: row.document_number ?? "",
    receiptNumber: row.receipt_number ?? "",
    date: String(row.document_date).slice(0, 10),
    dueDate: row.due_date ? String(row.due_date).slice(0, 10) : undefined,
    customer: row.customer as ReceiptPdfData["customer"],
    lines: (row.lines as ReceiptPdfData["lines"]).map(l => ({
      sku: l.sku ?? "",
      description: l.description ?? "",
      unit: l.unit ?? "Each",
      quantity: Number(l.quantity ?? 0),
      unitPrice: Number(l.unitPrice ?? 0),
      lineKind: l.lineKind,
    })),
    delivery: row.delivery as ReceiptPdfData["delivery"],
    tax: Number((row.totals as { tax?: number })?.tax ?? 0),
    subtotal: Number((row.totals as { subtotal?: number })?.subtotal ?? 0),
    total: Number((row.totals as { total?: number })?.total ?? 0),
    paid: Number((row.payment as { amountPaid?: number })?.amountPaid ?? 0),
    balance: Number((row.totals as { balance?: number })?.balance ?? 0),
    notes: row.notes ?? "",
    status: row.status,
    paymentMethod: (row.payment as { method?: string })?.method ?? "Bank transfer",
    paymentReference: (row.payment as { reference?: string })?.reference ?? "",
    salesRep: row.sales_rep ?? undefined,
    payments: [],
    logoDataUrl,
  };
  
  const blob = await createReceiptPdf(pdfData, loadServerPdfFont);
  const buffer = Buffer.from(await blob.arrayBuffer());
  
  const stem = (pdfData.number || `invoice-${pdfData.date}`).replace(/[^A-Za-z0-9-]/g, "");
  const filename = `${stem}.pdf`;
  
  return { blob: buffer, filename };
}