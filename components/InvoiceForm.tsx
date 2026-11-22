"use client";

import React from "react";
import { saveDraft, issueDraft, loadInvoice, listPayments, recordPayment } from "@/app/actions";
import { money } from "@/lib/utils";

type Line = { sku: string; description: string; unit: string; quantity: number; unitPrice: number; lineKind: string; panel?: string; hours?: number; rate?: number };
type Customer = { name: string; contact: string; email: string; phone: string; address: string; deliveryAddress: string; vehicle: string; registration: string; orderRef: string; tin: string };

const emptyCustomer: Customer = { name: "", contact: "", email: "", phone: "", address: "", deliveryAddress: "", vehicle: "", registration: "", orderRef: "", tin: "" };
const emptyLine: Line = { sku: "", description: "", unit: "Each", quantity: 1, unitPrice: 0, lineKind: "part" };

interface InvoiceFormProps {
  drafts: Array<{ id: string; date: string; customer: string; total: number; documentNumber: string; status: string; document_kind?: string | null }>;
  subject: string;
  onOpenInvoice: (id: string) => void;
  onNewInvoice: () => void;
  customer: Customer; setCustomer: React.Dispatch<React.SetStateAction<Customer>>;
  lines: Line[]; setLines: React.Dispatch<React.SetStateAction<Line[]>>;
  date: string; setDate: React.Dispatch<React.SetStateAction<string>>;
  dueDate: string; setDueDate: React.Dispatch<React.SetStateAction<string>>;
  delivery: number; setDelivery: React.Dispatch<React.SetStateAction<number>>;
  method: string; setMethod: React.Dispatch<React.SetStateAction<string>>;
  deliveryManual: boolean; setDeliveryManual: React.Dispatch<React.SetStateAction<boolean>>;
  tax: number; setTax: React.Dispatch<React.SetStateAction<number>>;
  paid: number; setPaid: React.Dispatch<React.SetStateAction<number>>;
  notes: string; setNotes: React.Dispatch<React.SetStateAction<string>>;
  salesRep: string; setSalesRep: React.Dispatch<React.SetStateAction<string>>;
  paymentMethod: string; setPaymentMethod: React.Dispatch<React.SetStateAction<string>>;
  paymentReference: string; setPaymentReference: React.Dispatch<React.SetStateAction<string>>;
  newPayment: number; setNewPayment: React.Dispatch<React.SetStateAction<number>>;
  payments: Array<{ receipt_number: string; received_at: string; amount: number; method: string; reference: string }>; setPayments: React.Dispatch<React.SetStateAction<Array<{ receipt_number: string; received_at: string; amount: number; method: string; reference: string }>>>;
  documentNumber: string; setDocumentNumber: React.Dispatch<React.SetStateAction<string>>;
  receiptNumber: string; setReceiptNumber: React.Dispatch<React.SetStateAction<string>>;
  status: string; setStatus: React.Dispatch<React.SetStateAction<string>>;
  documentType: "invoice" | "receipt"; setDocumentType: React.Dispatch<React.SetStateAction<"invoice" | "receipt">>;
  documentKind: "consumable" | "automobile_works"; setDocumentKind: React.Dispatch<React.SetStateAction<"consumable" | "automobile_works">>;
  activeSection: "edit" | "preview"; setActiveSection: React.Dispatch<React.SetStateAction<"edit" | "preview">>;
  subtotal: number;
  deliveryAmount: number;
  total: number;
  balance: number;
  message: string; setMessage: React.Dispatch<React.SetStateAction<string>>;
  savedId: string | undefined; setSavedId: React.Dispatch<React.SetStateAction<string | undefined>>;
  isPending: boolean; setIsPending: React.Dispatch<React.SetStateAction<boolean>>;
}

const startTransition = (callback: () => void) => {
  Promise.resolve().then(callback);
};

export function InvoiceForm({
  drafts, subject, onOpenInvoice, onNewInvoice,
  customer, setCustomer,
  lines, setLines,
  date, setDate,
  dueDate, setDueDate,
  delivery, setDelivery,
  method, setMethod,
  deliveryManual, setDeliveryManual,
  tax, setTax,
  paid, setPaid,
  notes, setNotes,
  salesRep, setSalesRep,
  paymentMethod, setPaymentMethod,
  paymentReference, setPaymentReference,
  newPayment, setNewPayment,
  payments, setPayments,
  documentNumber, setDocumentNumber,
  receiptNumber, setReceiptNumber,
  status, setStatus,
  documentType, setDocumentType,
  documentKind, setDocumentKind,
  activeSection, setActiveSection,
  subtotal,
  deliveryAmount,
  total,
  balance,
  message, setMessage,
  savedId, setSavedId,
  isPending, setIsPending,
}: InvoiceFormProps) {
  const setLine = (i: number, key: keyof Line, value: string | number) =>
    setLines((old) => old.map((l, j) => (j === i ? { ...l, [key]: value } : l)));

  const draftPayload = () => ({
    id: savedId,
    documentKind,
    documentDate: date,
    dueDate: dueDate || undefined,
    customer,
    lines: lines.filter((l) => l.description.trim()),
    delivery: { method, amount: deliveryAmount },
    tax: Number(tax) || 0,
    payment: { amountPaid: Number(paid) || 0, method: paymentMethod, reference: paymentReference },
    notes,
    salesRep,
  });

  const save = () => {
    setIsPending(true);
    Promise.resolve().then(async () => {
      try {
        if (status !== "draft") throw new Error("Issued invoices are locked. Create a new invoice for changes.");
        const result = await saveDraft(draftPayload());
        setSavedId(result.id);
        setMessage("Draft saved to the Auto Sales workspace.");
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "Could not save draft.");
      } finally {
        setIsPending(false);
      }
    });
  };

  const issue = () => {
    setIsPending(true);
    Promise.resolve().then(async () => {
      try {
        if (status !== "draft") throw new Error("This invoice has already been issued.");
        const draft = await saveDraft(draftPayload());
        setSavedId(draft.id);
        const result = await issueDraft(draft.id);
        setDocumentNumber(result.documentNumber);
        setReceiptNumber(result.receiptNumber ?? "");
        setStatus(result.status);
        setPayments(await listPayments(draft.id));
        setMessage(`Issued ${result.documentNumber}.`);
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "Could not issue invoice.");
      } finally {
        setIsPending(false);
      }
    });
  };

  const openInvoice = (id: string) => {
    setIsPending(true);
    Promise.resolve().then(async () => {
      try {
        const row = await loadInvoice(id);
        setSavedId(row.id);
        setCustomer({ ...emptyCustomer, ...row.customer });
        setLines(row.lines.map((l: Record<string, unknown>) => ({ ...emptyLine, ...l, lineKind: (l.lineKind as string) || "part" })));
        setDate(String(row.document_date).slice(0, 10));
        setDueDate(row.due_date ? String(row.due_date).slice(0, 10) : "");
        setDelivery(Number(row.delivery.amount));
        setMethod(row.delivery.method);
        setTax(Number(row.totals.tax ?? 0));
        setPaid(Number(row.payment.amountPaid ?? 0));
        setPaymentMethod(row.payment.method || "Bank transfer");
        setPaymentReference(row.payment.reference || "");
        setNewPayment(0);
        setNotes(row.notes);
        setSalesRep(row.sales_rep || "");
        setDocumentNumber(row.document_number ?? "");
        setReceiptNumber(row.receipt_number ?? "");
        setStatus(row.status);
        setDocumentKind(row.document_kind === "automobile_works" ? "automobile_works" : "consumable");
        setPayments(await listPayments(id));
        setMessage(`Opened ${row.document_number || "draft invoice"}.`);
        setActiveSection("edit");
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "Could not open invoice.");
      } finally {
        setIsPending(false);
      }
    });
  };

  const pay = () => {
    setIsPending(true);
    Promise.resolve().then(async () => {
      try {
        if (!savedId) throw new Error("Save the invoice first.");
        const result = await recordPayment(savedId, Number(newPayment), paymentMethod, paymentReference);
        setReceiptNumber(result.receiptNumber);
        setStatus(result.status);
        setPaid(paid + Number(newPayment));
        setMessage(`Payment recorded. Receipt ${result.receiptNumber}. Balance ${money(result.balance)}.`);
        setPayments(await listPayments(savedId));
        setNewPayment(0);
        setPaymentReference("");
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "Could not record payment.");
      } finally {
        setIsPending(false);
      }
    });
  };

  return (
    <section className={`editor ${activeSection === "preview" ? "mobile-hidden" : ""}`} aria-label="Invoice details">
      <div className="editor-toolbar">
        <div>
          <span className="step-number">01</span>
          <div>
            <strong>Invoice details</strong>
            <small>Fill in your customer and product information</small>
          </div>
        </div>
        <span className="draft-badge">DRAFT</span>
      </div>
      <div className="editor-scroll">
        <div inert={status !== "draft"}>
          <section className="form-section">
            <div className="section-heading"><span>00</span><h2>Document kind</h2></div>
            <div className="form-grid two">
              <label>Invoice kind<select value={documentKind} disabled={!!savedId || status !== "draft"} onChange={e => setDocumentKind(e.target.value as "consumable" | "automobile_works")}>
                <option value="consumable">Consumable (parts, fluids, filters)</option>
                <option value="automobile_works">Automobile-related (body works, spraying, workmanship, spare parts, others)</option>
              </select><span className="tooltip">Choose document type - cannot change after first save</span></label>
              <p className="form-note"><span>ⓘ</span> {documentKind === "consumable" ? "Standard product invoice for consumable parts." : "Workshop invoice with labour, body works, spraying, and fitted parts."}</p>
            </div>
          </section>
          <section className="form-section">
            <div className="section-heading"><span>01</span><h2>Invoice information</h2></div>
            <div className="form-grid three">
              <label>Invoice date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /><span className="tooltip">The date this invoice is issued</span></label>
              <label>Due date <span className="optional">OPTIONAL</span><input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /><span className="tooltip">Payment due date (defaults to invoice date if not set)</span></label>
              <label>PO / order reference<input value={customer.orderRef} onChange={(e) => setCustomer({ ...customer, orderRef: e.target.value })} placeholder="e.g. PO-1042" /><span className="tooltip">Your customer&apos;s purchase order or reference number</span></label>
              <label>Document number<input value="Assigned after approval" disabled aria-label="Document number will be assigned after approval" /></label>
            </div>
          </section>
          <section className="form-section">
            <div className="section-heading"><span>02</span><h2>Customer & delivery</h2></div>
            <div className="form-grid two">
              <label>Customer / Business name<input value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} placeholder="Customer or business name" /><span className="tooltip">Registered business name or individual&apos;s full name</span></label>
              <label>Contact person<input value={customer.contact} onChange={(e) => setCustomer({ ...customer, contact: e.target.value })} placeholder="Full name" /><span className="tooltip">Primary contact person at the customer&apos;s business</span></label>
              <label>Email address <span className="optional">OPTIONAL</span><input type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} placeholder="customer@example.com" /><span className="tooltip">For sending receipts and correspondence</span></label>
              <label>Telephone<input value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} placeholder="+233 \u2026" /><span className="tooltip">Ghana format: +233 XX XXX XXXX or 0XX XXX XXXX</span></label>
              <label>TIN / VAT <span className="optional">OPTIONAL</span><input value={customer.tin} onChange={(e) => setCustomer({ ...customer, tin: e.target.value })} placeholder="Tax identification number" /><span className="tooltip">Ghana Revenue Authority Tax Identification Number</span></label>
              <label>Vehicle / engine <span className="optional">OPTIONAL</span><input value={customer.vehicle} onChange={(e) => setCustomer({ ...customer, vehicle: e.target.value })} placeholder="Make, model, engine" /><span className="tooltip">Vehicle make, model, and engine code for parts compatibility</span></label>
              <label>Registration <span className="optional">OPTIONAL</span><input value={customer.registration} onChange={(e) => setCustomer({ ...customer, registration: e.target.value })} placeholder="Number plate" /><span className="tooltip">Vehicle registration number plate (e.g., GR-1234-23)</span></label>
              <label className="span-two">Customer address<textarea rows={2} value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} placeholder="Street, area, city" /><span className="tooltip">Billing address for the customer</span></label>
              <label className="span-two">Delivery address<textarea rows={2} value={customer.deliveryAddress} onChange={(e) => setCustomer({ ...customer, deliveryAddress: e.target.value })} placeholder="If different from customer address" /><span className="tooltip">Delivery destination if different from billing address</span></label>
            </div>
            <div className="form-grid two delivery-row">
              <label>Delivery method<input value={method} onChange={(e) => { setMethod(e.target.value); setDeliveryManual(false); }} placeholder="e.g. Accra delivery" /><span className="tooltip">Delivery type: Accra delivery, Outside Accra, or Customer collects</span></label>
              <label>Delivery amount (GHS)<input type="number" min="0" step="0.01" value={deliveryAmount} onChange={(e) => { setDelivery(Number(e.target.value)); setDeliveryManual(true); }} /><span className="tooltip">Auto-calculated for Accra; enter manually for other locations</span></label>
            </div>
            <p className="form-note"><span>ⓘ</span> Accra: GHS 100, free for orders above GHS 1,000. Other delivery is quoted.</p>
          </section>
          <section className="form-section products-section">
            <div className="section-heading"><span>03</span><h2>{documentKind === "automobile_works" ? "Work lines" : "Products"}</h2><span className="section-caption">{lines.length} of 12 lines</span></div>
            <p className="form-note product-guidance"><span>ⓘ</span> {documentKind === "automobile_works" ? "Add spare parts, body work, spraying, or workmanship lines." : "Include a part number or precise product specification. Confirm fitment and fluid grades."}</p>
            {lines.map((line, i) => (
              <div className="product-entry" key={i}>
                <div className="product-entry-top">
                  <span>LINE {String(i + 1).padStart(2, "0")}</span>
                  {lines.length > 1 && <button className="remove-line" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove</button>}
                </div>
                <div className="form-grid product-grid">
                  {documentKind === "automobile_works" && (
                    <label>Line type<select value={line.lineKind} onChange={e => setLine(i, "lineKind", e.target.value)}><span className="tooltip">Type of work or part</span>
                      <option value="spare_part">Spare part</option>
                      <option value="body_work">Body work</option>
                      <option value="spraying">Spraying</option>
                      <option value="workmanship">Workmanship</option>
                      <option value="other">Other</option>
                    </select></label>
                  )}
                  {line.lineKind === "body_work" || line.lineKind === "spraying" || line.lineKind === "workmanship" || line.lineKind === "labor" ? (
                    <>
                      <label className="product-description">Work description<input value={line.description} onChange={e => setLine(i, "description", e.target.value)} placeholder="Work performed" /><span className="tooltip">Description of work performed</span></label>
                      <label>Panel / area<input value={line.panel || ""} onChange={e => setLine(i, "panel", e.target.value)} placeholder="e.g. Front bumper" /><span className="tooltip">Body panel or area worked on</span></label>
                      <label>Hours<input type="number" min="0" step="0.01" value={line.quantity} onChange={e => setLine(i, "quantity", Number(e.target.value))} /><span className="tooltip">Labour hours</span></label>
                      <label>Rate (GHS)<input type="number" min="0" step="0.01" value={line.unitPrice || ""} onChange={e => setLine(i, "unitPrice", Number(e.target.value))} placeholder="0.00" /><span className="tooltip">Rate per hour in GHS</span></label>
                    </>
                  ) : (
                    <>
                      <label>Part number / SKU<input value={line.sku} onChange={e => setLine(i, "sku", e.target.value)} placeholder="Part number" /><span className="tooltip">Manufacturer part number or your internal SKU</span></label>
                      <label className="product-description">Product description / specification<input value={line.description} onChange={e => setLine(i, "description", e.target.value)} placeholder="Product and specifications" /><span className="tooltip">Full product name, specs, grade, viscosity, etc.</span></label>
                      <label>Unit<input value={line.unit} onChange={e => setLine(i, "unit", e.target.value)} placeholder="Each" /><span className="tooltip">Unit of measure: Each, Litre, Box, Pack, Set, etc.</span></label>
                      <label>Quantity<input type="number" min="0.01" step="0.01" value={line.quantity} onChange={e => setLine(i, "quantity", Number(e.target.value))} /><span className="tooltip">Quantity ordered (decimal allowed for fluids by litre)</span></label>
                      <label>Unit price (GHS)<input type="number" min="0" step="0.01" value={line.unitPrice || ""} onChange={e => setLine(i, "unitPrice", Number(e.target.value))} placeholder="0.00" /><span className="tooltip">Price per unit in GHS</span></label>
                    </>
                  )}
                  <div className="line-total"><span>LINE TOTAL</span><strong>{money((Number(line.quantity) || 0) * (Number(line.unitPrice) || 0))}</strong></div>
                </div>
              </div>
            ))}
            <button className="add-line" disabled={lines.length >= 12} onClick={() => setLines([...lines, emptyLine])}><span>＋</span> Add product line</button>
          </section>
        </div>
        <section className="form-section">
          <div className="section-heading"><span>04</span><h2>Payment & notes</h2></div>
          {status === "draft" ? (
            <div className="form-grid two">
              <label>Tax amount (GHS)<input type="number" min="0" step="0.01" value={tax} onChange={(e) => setTax(Number(e.target.value))} /><span className="tooltip">VAT or other taxes if applicable (0 if VAT exempt)</span></label>
              <label>Amount paid on issue (GHS)<input type="number" min="0" step="0.01" value={paid} onChange={(e) => setPaid(Number(e.target.value))} /><span className="tooltip">Amount customer pays now; creates a receipt if &gt; 0</span></label>
              <label>Payment method<input value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} placeholder="Bank transfer, cash, cheque" /><span className="tooltip">How payment was/will be made</span></label>
              <label>Payment reference <span className="optional">OPTIONAL</span><input value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder="Transaction reference" /><span className="tooltip">Bank transfer reference, cheque number, or cash note</span></label>
              <label>Sales representative <span className="optional">OPTIONAL</span><input value={salesRep} onChange={(e) => setSalesRep(e.target.value)} placeholder="Sales rep name" /><span className="tooltip">Staff member handling this sale</span></label>
              <div className="amount-preview span-two"><span>Remaining balance</span><strong>{money(balance)}</strong></div>
              <label className="span-two">Order notes / product compatibility<textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Special delivery instructions, fluid grade, VIN, or compatibility notes" /><span className="tooltip">Internal notes: VIN, fluid specs, special delivery instructions, etc.</span></label>
            </div>
          ) : (
            <>
              <div className="payment-entry">
                <div className="form-grid two">
                  <label>Payment received (GHS)<input type="number" min="0.01" step="0.01" value={newPayment || ""} onChange={(e) => setNewPayment(Number(e.target.value))} placeholder={`Up to ${balance.toFixed(2)}`} /><span className="tooltip">Amount received for this payment (cannot exceed balance due)</span></label>
                  <label>Payment method<input value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} placeholder="Bank transfer, cash, cheque" /><span className="tooltip">How this payment was made</span></label>
                  <label className="span-two">Reference / note<input value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder="Transfer reference or receipt note" /><span className="tooltip">Transaction reference or note for this payment</span></label>
                </div>
                <button className="secondary-button payment-button" onClick={pay} disabled={isPending || balance <= 0}>{isPending ? "Recording\u2026" : "Record payment & issue receipt"}</button>
              </div>
              <div className="payment-history">
                {payments.map((p) => (
                  <div key={p.receipt_number}>
                    <span>{p.receipt_number}</span>
                    <span>{new Date(p.received_at).toLocaleDateString("en-GH", { dateStyle: "medium" })}</span>
                    <span>{money(p.amount)}</span>
                    <span>{p.method}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
      <div className="editor-footer">
        <span className="save-status" role="status">{message}</span>
        <div className="footer-actions">
          <button className="secondary-button" onClick={save} disabled={isPending || status !== "draft"}>{isPending ? "Saving\u2026" : "Save draft"}</button>
          <button className="primary-button" onClick={issue} disabled={isPending || status !== "draft"}>{isPending ? "Issuing\u2026" : "Issue invoice"}<span>↗</span></button>
        </div>
      </div>
      <div className="mobile-tabs">
        <button className={activeSection === "edit" ? "selected" : ""} onClick={() => setActiveSection("edit")}>1. Details</button>
        <button className={activeSection === "preview" ? "selected" : ""} onClick={() => setActiveSection("preview")}>2. Preview</button>
      </div>
    </section>
  );
}