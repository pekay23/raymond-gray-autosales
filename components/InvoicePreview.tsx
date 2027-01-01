"use client";

import Image from "next/image";
import { money, emptyOr, formatDate } from "@/lib/utils";

interface InvoicePreviewProps {
  mobileHidden?:boolean;
  documentType: "invoice" | "receipt";
  documentNumber: string;
  receiptNumber: string;
  date: string;
  dueDate: string;
  customer: {
    name: string;
    contact: string;
    email: string;
    phone: string;
    address: string;
    deliveryAddress: string;
    vehicle: string;
    registration: string;
    orderRef: string;
    tin: string;
  };
  lines: Array<{
    sku: string;
    description: string;
    unit: string;
    quantity: number;
    unitPrice: number;
  }>;
  delivery: { method: string; amount: number };
  tax: number;
  subtotal: number;
  total: number;
  paid: number;
  balance: number;
  notes: string;
  status: string;
  paymentMethod: string;
  paymentReference: string;
  salesRep: string;
  payments: Array<{
    receipt_number: string;
    received_at: string;
    amount: number;
    method: string;
    reference: string;
  }>;
  onPrint: (type: "invoice" | "receipt") => void;
  onSavePdf: () => void;
  onSharePdf: () => void;
  onEmail: () => void;
  onWhatsApp: () => void;
  onExportCsv: () => void;
  onExportXls: () => void;
  canReceipt: boolean;
}

export function InvoicePreview({
  mobileHidden=false,  documentType,
  documentNumber,
  receiptNumber,
  date,
  dueDate,
  customer,
  lines,
  delivery,
  tax,
  subtotal,
  total,
  paid,
  balance,
  notes,
  status,
  paymentMethod,
  paymentReference,
  salesRep,
  payments,
  onPrint,
  onSavePdf,
  onSharePdf,
  onEmail,
  onWhatsApp,
  onExportCsv,
  onExportXls,
  canReceipt,
}: InvoicePreviewProps) {
  const isProForma = documentType === "invoice" && status === "draft" && paid <= 0;
  return (
    <aside className={mobileHidden?"preview-panel mobile-hidden":"preview-panel"}>
      <div className="preview-header">
        <div>
          <span className="live-dot" /> LIVE PREVIEW
        </div>
        <div className="export-actions">
          <button className="action-primary" onClick={() => onPrint("invoice")} aria-label="Print invoice preview">Print invoice</button>
          <button onClick={() => onPrint("receipt")} disabled={!canReceipt}>Print receipt</button>
          <button onClick={onSavePdf} disabled={documentType === "receipt" && !canReceipt}>Save PDF</button>
          <button onClick={onSharePdf} disabled={documentType === "receipt" ? !canReceipt : status === "draft"}>Share PDF</button>
          <button onClick={onEmail} disabled={documentType === "receipt" ? !canReceipt : status === "draft"}>Email</button>
          <button onClick={onWhatsApp} disabled={documentType === "receipt" ? !canReceipt : status === "draft"}>WhatsApp</button>
          <button onClick={onExportCsv}>CSV</button>
          <button onClick={onExportXls}>Excel</button>
        </div>
      </div>
      <article className="invoice-paper">
        <header className="paper-head">
          <div className="paper-brand">
            <Image src="/raymond-gray-wordmark.png" alt="Raymond Gray Autos" width={126} height={37} unoptimized className="paper-brand-wordmark" />
            <small>Raymond Gray Limited&nbsp; · &nbsp;3rd Mukose Link, Accra<br />0501 010 108&nbsp; · &nbsp;contactus@raymond-gray.org</small>
          </div>
          <div className="invoice-title">
            <span>{documentType === "receipt" ? "PAYMENT RECEIPT" : isProForma ? "PRO FORMA INVOICE" : "SALES INVOICE"}</span>
            <strong>{status.toUpperCase()}</strong>
          </div>
        </header>
        <div className="paper-meta">
          <div>
            <small>{documentType === "receipt" ? "RECEIPT NO." : "INVOICE NO."}</small>
            <strong>{documentType === "receipt" ? receiptNumber : documentNumber || "Assigned on issue"}</strong>
          </div>
          {documentType === "receipt" && (
            <div>
              <small>INVOICE REFERENCE</small>
              <strong>{emptyOr(documentNumber)}</strong>
            </div>
          )}
          <div>
            <small>{documentType === "receipt" ? "PAYMENT DATE" : "INVOICE DATE"}</small>
            <strong>
              {documentType === "receipt" && payments[0]?.received_at
                ? formatDate(payments[0].received_at)
                : emptyOr(date)}
            </strong>
          </div>
          {dueDate && (
            <div>
              <small>DUE DATE</small>
              <strong>{dueDate}</strong>
            </div>
          )}
          <div>
            <small>PAYMENT TERMS</small>
            <strong>Due on receipt</strong>
          </div>
          <div>
            <small>STATUS</small>
            <strong className="unpaid">
              {status === "draft" ? "Draft" : status === "paid" ? "Paid" : "Unpaid"}
            </strong>
          </div>
          <div>
            <small>ORDER REFERENCE</small>
            <strong>{emptyOr(customer.orderRef)}</strong>
          </div>
          <div>
            <small>DELIVERY METHOD</small>
            <strong>{emptyOr(delivery.method)}</strong>
          </div>
        </div>
        <div className="paper-band">CUSTOMER & DELIVERY</div>
        <div className="paper-customer">
          <div>
            <small>WORKSHOP / GARAGE</small>
            <strong>{emptyOr(customer.name)}</strong>
            {customer.address && <p>{customer.address}</p>}
            {customer.deliveryAddress && <p>Delivery: {customer.deliveryAddress}</p>}
          </div>
          <div>
            <small>CONTACT PERSON</small>
            <strong>{emptyOr(customer.contact)}</strong>
            <small>TELEPHONE</small>
            <strong>{emptyOr(customer.phone)}</strong>
            {customer.email && <><small>EMAIL</small><strong>{customer.email}</strong></>}
            {customer.tin && <><small>TIN / VAT</small><strong>{customer.tin}</strong></>}
            <small>VEHICLE / ENGINE</small>
            <strong>{emptyOr(customer.vehicle)}</strong>
            {customer.registration && <><small>REGISTRATION</small><strong>{customer.registration}</strong></>}
          </div>
        </div>
        <div className="paper-items">
          <div className="paper-table-head">
            <span>#</span>
            <span>PART NO. / SKU</span>
            <span>PRODUCT DESCRIPTION / SPECIFICATION</span>
            <span>UNIT</span>
            <span>QTY</span>
            <span>UNIT PRICE</span>
            <span>LINE TOTAL</span>
          </div>
          {lines.filter((l) => l.description.trim()).map((l, i) => (
            <div className="paper-table-row" key={i}>
              <span>{i + 1}</span>
              <span>{emptyOr(l.sku)}</span>
              <span>{emptyOr(l.description)}</span>
              <span>{l.unit || "Each"}</span>
              <span>{l.quantity || 0}</span>
              <span>{money(l.unitPrice || 0)}</span>
              <strong>{money((l.quantity || 0) * (l.unitPrice || 0))}</strong>
            </div>
          ))}
        </div>
        <div className="paper-bottom">
          <div className="paper-notes">
            <strong>ORDER NOTES / PRODUCT COMPATIBILITY</strong>
            {notes && <p>{notes}</p>}
          </div>
          <div className="paper-totals">
            <div><span>ITEMS SUBTOTAL</span><strong>{money(subtotal)}</strong></div>
            <div><span>DELIVERY</span><strong>{money(Number(delivery.amount) || 0)}</strong></div>
            <div><span>TAX (IF APPLICABLE)</span><strong>{money(Number(tax) || 0)}</strong></div>
            <div className="total-row"><span>INVOICE TOTAL</span><strong>{money(total)}</strong></div>
            <div>
              <span>{documentType === "receipt" ? "AMOUNT RECEIVED" : "AMOUNT PAID"}</span>
              <strong>{money(documentType === "receipt" ? Number(payments[0]?.amount ?? 0) : Number(paid) || 0)}</strong>
            </div>
            <div className="balance-row"><span>BALANCE DUE</span><strong>{money(balance)}</strong></div>
          </div>
        </div>
        <div className="paper-band payment-band">{documentType === "receipt" ? "PAYMENT RECEIPT DETAILS" : "PAYMENT INFORMATION"}</div>
        <div className="payment-placeholder">
          {documentType === "receipt" && (
            <>
              <strong>Received by:</strong> {emptyOr(salesRep) || "Sales Representative"}<br />
              <strong>Payment method:</strong> {emptyOr(payments[0]?.method || paymentMethod)}<br />
              <strong>Reference:</strong> {emptyOr(payments[0]?.reference || paymentReference)}<br />
            </>
          )}
          <strong>STANBIC BANK</strong> &nbsp;·&nbsp; Head Office Branch<br />
          Account name: Raymond Gray Limited &nbsp;·&nbsp; Account number: 9040001776511<br />
          Bank transfer or cheque payable to Raymond Gray Limited.
        </div>
        {isProForma && <div className="paper-disclaimer">PRO FORMA — PAYMENT HAS NOT BEEN RECEIVED. ISSUE THIS INVOICE AFTER CONFIRMING THE SALE.</div>}
        <footer className="paper-footer">raymond-gray.org&nbsp; · &nbsp;contactus@raymond-gray.org <span>RAYMOND GRAY LIMITED</span></footer>
      </article>
      <div className="preview-caption">
        <span>↗</span>
        <p>Save downloads the displayed PDF. Share opens your device&apos;s share options when supported; email and WhatsApp prepare a message and download the PDF to attach.</p>
      </div>
    </aside>
  );
}
