"use client";

import { useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { deleteDraft, listPayments, loadInvoice } from "./actions";
import { createReceiptPdf, type ReceiptPdfData } from "@/lib/receipt-pdf";
import { buildInvoiceRows, toCsv, toExcelXml } from "@/lib/exports.mjs";
import { calculateTotals } from "@/lib/receipt-domain.mjs";
import { money, dateToday } from "@/lib/utils";
import { InvoiceForm } from "@/components/InvoiceForm";
import { InvoiceTabs } from "@/components/InvoiceTabs";
import { InvoicePreview } from "@/components/InvoicePreview";

type Line = { sku: string; description: string; unit: string; quantity: number; unitPrice: number; lineKind: string; hours?: number; rate?: number; panel?: string; paintCode?: string };
type Customer = { name: string; contact: string; email: string; phone: string; address: string; deliveryAddress: string; vehicle: string; registration: string; orderRef: string; tin: string };

const emptyCustomer: Customer = { name:"",contact:"",email:"",phone:"",address:"",deliveryAddress:"",vehicle:"",registration:"",orderRef:"",tin:"" };
const emptyLine: Line = { sku:"",description:"",unit:"Each",quantity:1,unitPrice:0,lineKind:"part" };

interface InvoiceBuilderProps {
  drafts: { id: string; created_at: string; document_date: string; customer: unknown; totals: unknown; document_number: string | null; receipt_number: string | null; status: string; document_kind: string | null }[];
  issued: { id: string; created_at: string; document_date: string; customer: unknown; totals: unknown; document_number: string | null; receipt_number: string | null; status: string; document_kind: string | null }[];
  receipts: { id: string; created_at: string; document_date: string; customer: unknown; totals: unknown; document_number: string | null; receipt_number: string | null; status: string; document_kind: string | null }[];
  subject: string;
}

function mapRow(d: { id: string; created_at: string; document_date: string; customer: unknown; totals: unknown; document_number: string | null; receipt_number: string | null; status: string; document_kind: string | null }) {
  return { id: d.id, date: d.document_date, customer: (d.customer as { name?: string })?.name ?? "Untitled draft", total: Number((d.totals as { total?: number })?.total ?? 0), documentNumber: d.document_number ?? "", status: d.status, document_kind: d.document_kind ?? undefined };
}

export default function InvoiceBuilder({ drafts, issued, receipts, subject }: InvoiceBuilderProps) {
  const [activeTab, setActiveTab] = useState<"drafts" | "issued" | "receipts">("drafts");
  const [activeSection, setActiveSection] = useState<"edit" | "preview">("edit");
  const [searchQuery, setSearchQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | "consumable" | "automobile_works">("all");

  // Form state
  const [customer, setCustomer] = useState(emptyCustomer);
  const [lines, setLines] = useState<Line[]>([emptyLine]);
  const [date, setDate] = useState(dateToday);
  const [dueDate, setDueDate] = useState("");
  const [delivery, setDelivery] = useState(100);
  const [method, setMethod] = useState("Accra delivery");
  const [deliveryManual, setDeliveryManual] = useState(false);
  const [tax, setTax] = useState(0);
  const [paid, setPaid] = useState(0);
  const [notes, setNotes] = useState("");
  const [salesRep, setSalesRep] = useState("");
  const [message, setMessage] = useState("");
  const [savedId, setSavedId] = useState<string | undefined>();
  const [savedVersion,setSavedVersion] = useState<number | undefined>();
  const [documentNumber, setDocumentNumber] = useState("");
  const [receiptNumber, setReceiptNumber] = useState("");
  const [status, setStatus] = useState("draft");
  const [documentType, setDocumentType] = useState<"invoice" | "receipt">("invoice");
  const [documentKind, setDocumentKind] = useState<"consumable" | "automobile_works">("consumable");
  const [paymentMethod, setPaymentMethod] = useState("Bank transfer");
  const [paymentReference, setPaymentReference] = useState("");
  const [newPayment, setNewPayment] = useState(0);
  const [payments, setPayments] = useState<Array<{ receipt_number: string; received_at: string; amount: number; method: string; reference: string }>>([]);
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  const allDrafts = { drafts: drafts.map(mapRow), issued: issued.map(mapRow), receipts: receipts.map(mapRow) };
  const currentDrafts = allDrafts[activeTab] as { id: string; date: string; customer: string; total: number; documentNumber: string; status: string; document_kind?: string | null }[];

  const filteredDrafts = useMemo(() => {
    let result = currentDrafts;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(d =>
        d.customer.toLowerCase().includes(q) ||
        d.documentNumber.toLowerCase().includes(q) ||
        d.status.toLowerCase().includes(q)
      );
    }
    if (kindFilter !== "all") {
      result = result.filter(d => d.document_kind === kindFilter);
    }
    return result;
  }, [currentDrafts, searchQuery, kindFilter]);

  const { subtotal } = useMemo(() => calculateTotals(lines, 0, 0), [lines]);
  const deliveryAmount = deliveryManual ? (Number(delivery) || 0) : method.toLowerCase().includes("accra") ? (subtotal > 1000 ? 0 : 100) : (Number(delivery) || 0);
  const { total, balance } = useMemo(() => calculateTotals(lines, deliveryAmount + Number(tax), Number(paid)), [lines, deliveryAmount, tax, paid]);

  const openInvoice = async (id: string, duplicate = false) => {
    setIsPending(true);
    try {
      const row = await loadInvoice(id);
      const existingPayments = duplicate ? [] : await listPayments(id);
      setSavedId(duplicate ? undefined : row.id);
      setSavedVersion(duplicate ? undefined : row.version);
      setCustomer({ ...emptyCustomer, ...row.customer });
      setLines(row.lines.map((l: Record<string, unknown>) => ({ ...emptyLine, ...l, lineKind: (l.lineKind as string) || "part" })));
      setDate(String(row.document_date).slice(0, 10));
      setDueDate(row.due_date ? String(row.due_date).slice(0, 10) : "");
      setDelivery(Number(row.delivery.amount));
      setMethod(row.delivery.method);
      setTax(Number(row.totals.tax ?? 0));
      setPaid(duplicate ? 0 : Number(row.payment.amountPaid ?? 0));
      setPaymentMethod(row.payment.method || "Bank transfer");
      setPaymentReference(duplicate ? "" : row.payment.reference || "");
      setNewPayment(0);
      setNotes(row.notes);
      setSalesRep(row.sales_rep || "");
      setDocumentNumber(duplicate ? "" : row.document_number ?? "");
      setReceiptNumber(duplicate ? "" : row.receipt_number ?? "");
      setStatus(duplicate ? "draft" : row.status);
      setDocumentType("invoice");
      setDocumentKind(row.document_kind === "automobile_works" ? "automobile_works" : "consumable");
      setPayments(existingPayments);
      setMessage(duplicate ? "Invoice copied to a new draft. Save it when ready." : `Opened ${row.document_number || "draft invoice"}.`);
      setActiveSection("edit");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not open invoice.");
    } finally { setIsPending(false); }
  };

  const removeDraft = async (id: string) => {
    try {
      await deleteDraft(id);
      if (savedId === id) setSavedId(undefined);
      setMessage("Draft deleted.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete draft.");
    }
  };
  const duplicateInvoice = (id: string) => { void openInvoice(id, true); };

  const invoiceData = useMemo(() => ({
    type: documentType,
    number: documentNumber,
    receiptNumber,
    date,
    dueDate: dueDate || undefined,
    customer,
    lines: lines.filter((l) => l.description.trim()),
    delivery: { method, amount: deliveryAmount },
    tax: Number(tax) || 0,
    subtotal,
    total,
    paid: Number(paid) || 0,
    balance,
    notes,
    status: status.toUpperCase(),
    paymentMethod,
    paymentReference,
    salesRep,
    payments,
    documentKind,
  }), [documentType, documentNumber, receiptNumber, date, dueDate, customer, lines, deliveryAmount, tax, subtotal, total, paid, balance, notes, status, paymentMethod, paymentReference, salesRep, payments, documentKind, method]);

  const download = useCallback((filename: string, mime: string, content: string | Blob) => {
    const link = document.createElement("a");
    const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type: mime }));
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const exportData = useCallback((format: "csv" | "xls") => {
    const data = invoiceData;
    const rows = buildInvoiceRows(data);
    const stem = (data.number || `draft-${data.date}`).replace(/[^A-Za-z0-9-]/g, "");
    if (format === "csv") download(`${stem}.csv`, "text/csv;charset=utf-8", toCsv(rows));
    else download(`${stem}.xls`, "application/vnd.ms-excel;charset=utf-8", toExcelXml(rows));
  }, [download, invoiceData]);

  const receiptStem = useCallback(() => `${((documentType === "receipt" ? receiptNumber : documentNumber) || `draft-${date}`).replace(/[^A-Za-z0-9-]/g, "")}.pdf`, [documentType, receiptNumber, documentNumber, date]);

  const buildPdf = useCallback(async () => createReceiptPdf({ ...invoiceData, status: status.toLowerCase() } as ReceiptPdfData), [invoiceData, status]);

  const saveReceiptPdf = useCallback(async () => {
    try {
      if (documentType === "receipt") download(receiptStem(), "application/pdf", await buildPdf());
      else download(`${(documentNumber || `draft-${date}`).replace(/[^A-Za-z0-9-]/g, "")}.pdf`, "application/pdf", await createReceiptPdf({ ...invoiceData, status: status.toLowerCase() } as ReceiptPdfData));
      setMessage("PDF saved to this device.");
    } catch { setMessage("Could not create the PDF."); }
  }, [download, receiptStem, buildPdf, documentType, documentNumber, date, invoiceData, status]);

  const shareReceiptPdf = useCallback(async () => {
    try {
      const blob = await buildPdf();
      const file = new File([blob], receiptStem(), { type: "application/pdf" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `Raymond Gray ${documentType} ${documentType === "receipt" ? receiptNumber : documentNumber}`, text: customer.name });
        setMessage("Document shared.");
      } else { download(receiptStem(), "application/pdf", blob); setMessage("PDF saved. Attach it from Downloads or Files to share it."); }
    } catch (error) { if (error instanceof Error && error.name === "AbortError") return; setMessage("Could not share the receipt PDF."); }
  }, [download, receiptStem, buildPdf, receiptNumber, documentNumber, documentType, customer]);

  const emailReceipt = useCallback(async () => {
    if (!customer.email) { setMessage("Add the customer email address first."); return; }
    try {
      download(receiptStem(), "application/pdf", await buildPdf());
      const label = documentType === "receipt" ? `payment receipt ${receiptNumber}` : `invoice ${documentNumber}`;
      const subject = encodeURIComponent(`Raymond Gray ${label}`);
      const body = encodeURIComponent(`Hello ${customer.contact || customer.name},\n\nPlease find your Raymond Gray ${label}.\n\nAttach the downloaded PDF before sending.\n\nRaymond Gray Limited`);
      window.location.href = `mailto:${encodeURIComponent(customer.email)}?subject=${subject}&body=${body}`;
      setMessage("PDF saved. Attach it to the email draft before sending.");
    } catch { setMessage("Could not prepare the receipt email."); }
  }, [download, receiptStem, buildPdf, receiptNumber, documentNumber, documentType, customer]);

  const whatsappReceipt = useCallback(async () => {
    const digits = (customer.phone || "").replace(/\D/g, "");
    const recipient = digits.startsWith("233") ? digits : digits.startsWith("0") ? `233${digits.slice(1)}` : digits.length === 9 ? `233${digits}` : digits;
    if (!recipient) { setMessage("Add the customer phone number first."); return; }
    const tab = window.open("about:blank", "_blank", "noopener,noreferrer");
    try { download(receiptStem(), "application/pdf", await buildPdf()); const label = documentType === "receipt" ? `payment receipt ${receiptNumber}` : `invoice ${documentNumber}`; const text = encodeURIComponent(`Hello ${customer.contact || customer.name}, please find your Raymond Gray ${label}. Attach the downloaded PDF before sending.`); if (tab) tab.location.href = `https://wa.me/${recipient}?text=${text}`; else window.location.href = `https://wa.me/${recipient}?text=${text}`; setMessage("PDF saved. Attach it in WhatsApp before sending."); } catch { tab?.close(); setMessage("Could not prepare the WhatsApp message."); }
  }, [download, receiptStem, buildPdf, receiptNumber, documentNumber, documentType, customer]);

  const printDocument = useCallback((type: "invoice" | "receipt") => {
    if (type === "receipt" && !receiptNumber) return;
    setDocumentType(type);
    setTimeout(() => window.print(), 30);
  }, [receiptNumber]);

  const canReceipt: boolean = Boolean(documentType === "receipt" || (status !== "draft" && receiptNumber));

  return (
    <>
      <div className="mobile-tabs">
        <button className={activeSection === "edit" ? "selected" : ""} onClick={() => setActiveSection("edit")}>1. Details</button>
        <button className={activeSection === "preview" ? "selected" : ""} onClick={() => setActiveSection("preview")}>2. Preview</button>
      </div>
      <div className="document-filters">
        <input type="search" placeholder="Search by customer, number, status..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="search-input" />
        <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value as "all" | "consumable" | "automobile_works")} className="filter-select">
          <option value="all">All kinds</option>
          <option value="consumable">Consumable</option>
          <option value="automobile_works">Automobile works</option>
        </select>
      </div>
      <InvoiceTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        counts={{ drafts: drafts.length, issued: issued.length, receipts: receipts.length }}
      />
      <div className="builder-grid">
        <InvoiceForm
          items={filteredDrafts}
          activeTab={activeTab}
          subject={subject}
          // Form state
          customer={customer} setCustomer={setCustomer}
          lines={lines} setLines={setLines}
          date={date} setDate={setDate}
          dueDate={dueDate} setDueDate={setDueDate}
          delivery={delivery} setDelivery={setDelivery}
          method={method} setMethod={setMethod}
          deliveryManual={deliveryManual} setDeliveryManual={setDeliveryManual}
          tax={tax} setTax={setTax}
          paid={paid} setPaid={setPaid}
          notes={notes} setNotes={setNotes}
          salesRep={salesRep} setSalesRep={setSalesRep}
          // Payment state
          paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod}
          paymentReference={paymentReference} setPaymentReference={setPaymentReference}
          newPayment={newPayment} setNewPayment={setNewPayment}
          payments={payments} setPayments={setPayments}
          // Document state
          documentNumber={documentNumber} setDocumentNumber={setDocumentNumber}
          receiptNumber={receiptNumber} setReceiptNumber={setReceiptNumber}
          status={status} setStatus={setStatus}
          documentType={documentType} setDocumentType={setDocumentType}
          documentKind={documentKind} setDocumentKind={setDocumentKind}
          // UI state
          activeSection={activeSection} setActiveSection={setActiveSection}
          // Computed
          subtotal={subtotal}
          deliveryAmount={deliveryAmount}
          total={total}
          balance={balance}
          // Handlers
          message={message} setMessage={setMessage}
          savedId={savedId} setSavedId={setSavedId} savedVersion={savedVersion} setSavedVersion={setSavedVersion}
          isPending={isPending} setIsPending={setIsPending}
          onItemClick={openInvoice}
          onNewClick={() => { setSavedId(undefined); setSavedVersion(undefined); setCustomer(emptyCustomer); setLines([emptyLine]); setDate(dateToday); setDueDate(""); setDelivery(100); setMethod("Accra delivery"); setDeliveryManual(false); setTax(0); setPaid(0); setNotes(""); setSalesRep(""); setDocumentNumber(""); setReceiptNumber(""); setStatus("draft"); setDocumentType("invoice"); setDocumentKind("consumable"); setPaymentMethod("Bank transfer"); setPaymentReference(""); setNewPayment(0); setPayments([]); setMessage(""); setActiveSection("edit"); }}
          onDraftDeleted={removeDraft}
          onDraftDuplicated={duplicateInvoice}
        />
        <InvoicePreview
            mobileHidden={activeSection!=="preview"}
            documentType={documentType}
            documentNumber={documentNumber}
            receiptNumber={receiptNumber}
            date={date}
            dueDate={dueDate}
            customer={customer}
            lines={lines}
            delivery={{ method, amount: deliveryAmount }}
            tax={Number(tax) || 0}
            subtotal={subtotal}
            total={total}
            paid={Number(paid) || 0}
            balance={balance}
            notes={notes}
            status={status}
            paymentMethod={paymentMethod}
            paymentReference={paymentReference}
            salesRep={salesRep}
            payments={payments}
            onPrint={printDocument}
            onSavePdf={saveReceiptPdf}
            onSharePdf={shareReceiptPdf}
            onEmail={emailReceipt}
            onWhatsApp={whatsappReceipt}
            onExportCsv={() => exportData("csv")}
            onExportXls={() => exportData("xls")}
            canReceipt={canReceipt}
          />
      </div>
      <span className="sr-only">Signed in subject: {subject}</span>
    </>
  );
}
