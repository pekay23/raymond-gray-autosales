import { jsPDF } from "jspdf";

export type ReceiptPdfData = {
  type: "invoice" | "receipt";
  number: string;
  receiptNumber: string;
  date: string;
  customer: { name: string; contact: string; email: string; phone: string; address: string; deliveryAddress: string; vehicle: string; orderRef: string };
  lines: { sku: string; description: string; unit: string; quantity: number; unitPrice: number }[];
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
  payments: { receipt_number: string; received_at: string; amount: number; method: string; reference: string }[];
};

const navy: [number, number, number] = [19, 42, 67];
const teal: [number, number, number] = [19, 126, 135];
const ink: [number, number, number] = [38, 57, 73];
const muted: [number, number, number] = [103, 119, 132];
const money = (value: number) => `GHS ${(Number(value) || 0).toFixed(2)}`;

async function logoDataUrl() {
  const response = await fetch("/raymond-gray-wordmark.png");
  if (!response.ok) return undefined;
  const data = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let index = 0; index < data.length; index += 0x8000) binary += String.fromCharCode(...data.subarray(index, index + 0x8000));
  return `data:image/png;base64,${btoa(binary)}`;
}

export async function createReceiptPdf(data: ReceiptPdfData) {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const width = 210;
  const left = 14;
  const right = 196;
  const pageBottom = 283;
  const logo = await logoDataUrl().catch(() => undefined);
  let y = 14;

  const label = (text: string, x: number, top: number, color = muted) => {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(6.5);
    pdf.setTextColor(...color);
    pdf.text(text.toUpperCase(), x, top);
  };
  const value = (text: string, x: number, top: number, size = 9, color = ink) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    pdf.text(text || "—", x, top, { maxWidth: 82 });
  };
  const rule = (top: number, color: [number, number, number] = navy, thickness = 0.45) => {
    pdf.setDrawColor(...color);
    pdf.setLineWidth(thickness);
    pdf.line(left, top, right, top);
  };
  const band = (text: string, top: number, color: [number, number, number] = navy) => {
    pdf.setFillColor(...color);
    pdf.rect(left, top, right - left, 7, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(255, 255, 255);
    pdf.text(text.toUpperCase(), left + 3, top + 4.7);
  };
  const footer = () => {
    pdf.setDrawColor(226, 232, 236);
    pdf.line(left, 285, right, 285);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...muted);
    pdf.text("raymond-gray.org  ·  contactus@raymond-gray.org", left, 290);
    pdf.setFont("helvetica", "bold");
    pdf.text("RAYMOND GRAY LIMITED", right, 290, { align: "right" });
  };
  const newPage = () => {
    footer();
    pdf.addPage();
    y = 15;
  };
  const ensure = (height: number) => { if (y + height > pageBottom) newPage(); };

  if (logo) pdf.addImage(logo, "PNG", left, y, 48, 14, undefined, "FAST");
  else value("RAYMOND GRAY", left, y + 8, 16, navy);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.setTextColor(...navy);
  pdf.text(data.type === "receipt" ? "PAYMENT RECEIPT" : "SALES INVOICE", right, y + 6, { align: "right" });
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7);
  pdf.setTextColor(...teal);
  pdf.text("AUTOMOTIVE PARTS  ·  FILTERS  ·  LUBRICANTS  ·  CONSUMABLES", left, y + 17);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.5);
  pdf.setTextColor(...muted);
  pdf.text("Raymond Gray Limited  ·  3rd Mukose Link, Accra  ·  0501 010 108  ·  contactus@raymond-gray.org", left, y + 22);
  y += 27;
  rule(y, navy, 0.8);
  y += 9;

  const meta = [
    [data.type === "receipt" ? "Receipt no." : "Invoice no.", data.type === "receipt" ? data.receiptNumber : data.number],
    ...(data.type === "receipt" ? [["Invoice reference", data.number] as string[]] : []),
    [data.type === "receipt" ? "Payment date" : "Invoice date", data.date || "—"],
    ["Status", data.status],
    ["Order reference", data.customer.orderRef || "—"],
    ["Delivery method", data.delivery.method || "—"],
    ["Payment terms", "Due on receipt"],
  ];
  const metaWidth = (right - left) / 4;
  meta.forEach(([key, text], index) => {
    const row = Math.floor(index / 4);
    const x = left + (index % 4) * metaWidth;
    label(key, x, y + row * 16);
    value(text, x, y + row * 16 + 5, 8);
  });
  y += Math.ceil(meta.length / 4) * 16 + 3;

  band("Customer & delivery", y);
  y += 12;
  label("Workshop / garage", left + 2, y);
  value(data.customer.name || "Customer name", left + 2, y + 5, 9);
  const address = [data.customer.address, data.customer.deliveryAddress && `Delivery: ${data.customer.deliveryAddress}`].filter(Boolean).join("\n");
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(...muted);
  const addressLines = pdf.splitTextToSize(address || "Customer address", 82);
  pdf.text(addressLines, left + 2, y + 10);
  const detailX = left + 94;
  label("Contact person", detailX, y);
  value(data.customer.contact, detailX, y + 5, 8);
  label("Telephone", detailX, y + 12);
  value(data.customer.phone, detailX, y + 17, 8);
  let detailBottom = y + 17;
  if (data.customer.email) { label("Email", detailX, y + 24); value(data.customer.email, detailX, y + 29, 8); detailBottom = y + 29; }
  label("Vehicle / engine", detailX, detailBottom + 7);
  value(data.customer.vehicle, detailX, detailBottom + 12, 8);
  y += Math.max(addressLines.length * 4 + 12, detailBottom - y + 17) + 6;

  const tableHeader = () => {
    pdf.setFillColor(234, 244, 255);
    pdf.rect(left, y, right - left, 8, "F");
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(6.2); pdf.setTextColor(...navy);
    const columns: [string, number, "left" | "right"][] = [["#", left + 2, "left"], ["PART NO. / SKU", left + 10, "left"], ["PRODUCT DESCRIPTION / SPECIFICATION", left + 39, "left"], ["UNIT", left + 112, "left"], ["QTY", left + 130, "right"], ["UNIT PRICE", left + 151, "right"], ["LINE TOTAL", right - 2, "right"]];
    columns.forEach(([text, x, align]) => pdf.text(text, x, y + 5.3, { align }));
    y += 8;
  };
  tableHeader();
  for (const [index, line] of data.lines.entries()) {
    const description = pdf.splitTextToSize(line.description || "Product description", 70);
    const rowHeight = Math.max(8, description.length * 3.4 + 3);
    ensure(rowHeight + 1);
    if (y === 15) tableHeader();
    pdf.setDrawColor(232, 237, 240); pdf.setLineWidth(0.2); pdf.line(left, y + rowHeight, right, y + rowHeight);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(7); pdf.setTextColor(...muted);
    pdf.text(String(index + 1), left + 2, y + 5);
    pdf.text(pdf.splitTextToSize(line.sku || "—", 25)[0], left + 10, y + 5);
    pdf.text(description.slice(0, Math.max(1, Math.floor((rowHeight - 2) / 3.4))), left + 39, y + 4.5);
    pdf.text(line.unit || "—", left + 112, y + 5);
    pdf.text(String(line.quantity || 0), left + 138, y + 5, { align: "right" });
    pdf.text(money(line.unitPrice), right - 25, y + 5, { align: "right" });
    pdf.setFont("helvetica", "bold"); pdf.setTextColor(...ink);
    pdf.text(money(Number(line.quantity) * Number(line.unitPrice)), right - 2, y + 5, { align: "right" });
    y += rowHeight;
  }

  ensure(74);
  y += 6;
  label("Order notes / product compatibility", left + 2, y);
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(...muted);
  pdf.text(pdf.splitTextToSize(data.notes || "—", 78).slice(0, 6), left + 2, y + 6);
  const totalsX = left + 92;
  const totals = [["Items subtotal", data.subtotal], ["Delivery", data.delivery.amount], ["Tax (if applicable)", data.tax], ["Invoice total", data.total], [data.type === "receipt" ? "Amount received" : "Amount paid", data.type === "receipt" ? Number(data.payments[0]?.amount ?? 0) : data.paid], ["Balance due", data.balance]] as const;
  totals.forEach(([name, amount], index) => {
    const top = y - 4 + index * 7;
    if (index === 3) { pdf.setFillColor(230, 243, 243); pdf.rect(totalsX - 1, top - 5, right - totalsX + 1, 7, "F"); }
    if (index === 5) { pdf.setFillColor(255, 242, 213); pdf.rect(totalsX - 1, top - 5, right - totalsX + 1, 7, "F"); }
    pdf.setFont("helvetica", index === 3 || index === 5 ? "bold" : "normal"); pdf.setFontSize(8); pdf.setTextColor(...(index === 3 ? teal : index === 5 ? [102, 79, 36] as [number, number, number] : muted));
    pdf.text(name.toUpperCase(), totalsX + 2, top);
    pdf.text(money(Number(amount)), right - 2, top, { align: "right" });
  });
  y += 43;
  band(data.type === "receipt" ? "Payment receipt details" : "Payment information", y, teal);
  y += 12;
  if (data.type === "receipt") {
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(...muted);
    pdf.text(`Received by: Sales Representative     Payment method: ${data.payments[0]?.method || data.paymentMethod || "—"}`, left + 2, y);
    pdf.text(`Reference: ${data.payments[0]?.reference || data.paymentReference || "—"}`, left + 2, y + 5);
    y += 10;
  }
  pdf.setFont("helvetica", "bold"); pdf.setFontSize(8); pdf.setTextColor(...ink);
  pdf.text("STANBIC BANK  ·  HEAD OFFICE BRANCH", left + 2, y);
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(...muted);
  pdf.text("Account name: Raymond Gray Limited  ·  Account number: 9040001776511", left + 2, y + 5);
  pdf.text("Bank transfer or cheque payable to Raymond Gray Limited.", left + 2, y + 10);
  footer();
  return pdf.output("blob");
}
