import { jsPDF } from "jspdf";

export type ReceiptPdfData = {
  type: "invoice" | "receipt";
  documentKind?: "consumable" | "automobile_works";
  number: string;
  receiptNumber: string;
  date: string;
  dueDate?: string;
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
    tin?: string;
  };
  lines: { sku: string; description: string; unit: string; quantity: number; unitPrice: number; lineKind?: string }[];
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
  salesRep?: string;
  payments: { receipt_number: string; received_at: string; amount: number; method: string; reference: string }[];
  logoDataUrl?: string; // Optional logo data URL (for server-side generation)
};

const navy: [number, number, number] = [19, 42, 67];
const teal: [number, number, number] = [19, 126, 135];
const ink: [number, number, number] = [38, 57, 73];
const muted: [number, number, number] = [103, 119, 132];
const money = (value: number) => `GHS ${(Number(value) || 0).toFixed(2)}`;

const emptyOr = (value: string | undefined | null, fallback = "") => (value?.trim() ? value : fallback);

export type PdfFontLoader = (path: string) => Promise<ArrayBuffer | undefined>;

const browserFontLoader: PdfFontLoader = async path => {
  const response = await fetch(path);
  return response.ok ? response.arrayBuffer() : undefined;
};

async function registerProjectFonts(pdf: jsPDF, loadFont: PdfFontLoader) {
  const fonts = [
    ["/fonts/DM_Sans/DMSans-Pdf-Regular.ttf", "DMSans", "normal"],
    ["/fonts/DM_Sans/DMSans-Pdf-Bold.ttf", "DMSans", "bold"],
    ["/fonts/DM_Mono/DMMono-Regular.ttf", "DMMono", "normal"],
    ["/fonts/DM_Mono/DMMono-Medium.ttf", "DMMono", "bold"],
  ] as const;
  for (const [path, family, style] of fonts) {
    try {
      const buffer = await loadFont(path);
      if (!buffer) continue;
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
      pdf.addFileToVFS(`${family}-${style}.ttf`, btoa(binary));
      pdf.addFont(`${family}-${style}.ttf`, family, style);
    } catch {
      // Keep the built-in PDF font fallback if an asset cannot be loaded.
    }
  }
  // Explicitly select a complete family: no unregistered font or style warnings.
  const styles = pdf.getFontList().DMSans ?? [];
  return styles.includes("normal") && styles.includes("bold") ? "DMSans" : "helvetica";
}

// Logo loading - client-side only (server actions pass logo separately)
async function loadLogo(): Promise<string | undefined> {
  try {
    if (typeof window === "undefined") return undefined;
    const response = await fetch("/raymond-gray-wordmark.png");
    if (!response.ok) return undefined;
    const data = new Uint8Array(await response.arrayBuffer());
    let binary = "";
    for (let index = 0; index < data.length; index += 0x8000) binary += String.fromCharCode(...data.subarray(index, index + 0x8000));
    return `data:image/png;base64,${btoa(binary)}`;
  } catch {
    return undefined;
  }
}

export async function createReceiptPdf(data: ReceiptPdfData, loadFont: PdfFontLoader = browserFontLoader) {
  // Keep text and vector geometry crisp while using jsPDF's strongest stream
  // compression. The small transparent logo is embedded once per document.
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true, precision: 2 });
  const sansFamily = await registerProjectFonts(pdf, loadFont);
  const left = 19.05;
  const right = 190.95;
  const pageBottom = 277.95;
  let y = 19.05;

  const label = (text: string, x: number, top: number, color = muted) => {
    pdf.setFont(sansFamily, "normal");
    pdf.setFontSize(6.5);
    pdf.setTextColor(...color);
    pdf.text(text.toUpperCase(), x, top);
  };
  const value = (text: string, x: number, top: number, size = 9, color = ink) => {
    pdf.setFont(sansFamily, "bold");
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    pdf.text(text, x, top, { maxWidth: 82 });
  };
  const rule = (top: number, color: [number, number, number] = navy, thickness = 0.45) => {
    pdf.setDrawColor(...color);
    pdf.setLineWidth(thickness);
    pdf.line(left, top, right, top);
  };
  const band = (text: string, top: number, color: [number, number, number] = navy) => {
    pdf.setFillColor(...color);
    pdf.rect(left, top, right - left, 7, "F");
    pdf.setFont(sansFamily, "bold");
    pdf.setFontSize(7);
    pdf.setTextColor(255, 255, 255);
    pdf.text(text.toUpperCase(), left + 3, top + 4.7);
  };
  const footer = () => {
    pdf.setDrawColor(226, 232, 236);
    pdf.line(left, 284, right, 284);
    pdf.setFont(sansFamily, "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...muted);
    pdf.text("raymond-gray.org  ·  contactus@raymond-gray.org", left, 289);
    pdf.setFont(sansFamily, "bold");
    pdf.text("RAYMOND GRAY LIMITED", right, 289, { align: "right" });
  };
  const newPage = () => {
    footer();
    pdf.addPage();
    y = 19.05;
  };
  const ensure = (height: number) => { if (y + height > pageBottom) newPage(); };

  const logo = data.logoDataUrl ?? await loadLogo();
  const isProForma = data.type === "invoice" && data.status === "draft" && data.paid <= 0;
  if (logo) pdf.addImage(logo, "PNG", left, y, 45, 13, undefined, "SLOW");
  pdf.setFont(sansFamily, "bold");
  pdf.setFontSize(17);
  pdf.setTextColor(...navy);
  pdf.text(data.type === "receipt" ? "PAYMENT RECEIPT" : isProForma ? "PRO FORMA INVOICE" : "SALES INVOICE", right, y + 6, { align: "right" });
  pdf.setFont(sansFamily, "bold");
  pdf.setFontSize(7);
  pdf.setTextColor(...teal);
  const tagline = data.documentKind === "automobile_works"
    ? "BODY WORKS  ·  SPRAYING  ·  WORKMANSHIP  ·  SPARE PARTS  ·  OTHERS"
    : "AUTOMOTIVE PARTS  ·  FILTERS  ·  LUBRICANTS  ·  CONSUMABLES";
  pdf.text(tagline, left, y + 17);
  pdf.setFont(sansFamily, "normal");
  pdf.setFontSize(7.5);
  pdf.setTextColor(...muted);
  const contactLine = "Raymond Gray Limited  ·  3rd Mukose Link, Accra  ·  0501 010 108  ·  contactus@raymond-gray.org";
  pdf.text(pdf.splitTextToSize(contactLine, right - left), left, y + 22);
  y += 27;
  rule(y, navy, 0.8);
  y += 9;

  const meta = [
    [data.type === "receipt" ? "Receipt no." : "Invoice no.", data.type === "receipt" ? data.receiptNumber : data.number],
    ...(data.type === "receipt" ? [["Invoice reference", data.number] as string[]] : []),
    [data.type === "receipt" ? "Payment date" : "Invoice date", emptyOr(data.date)],
    ["Status", emptyOr(data.status)],
    ["Order reference", emptyOr(data.customer.orderRef)],
    ["Delivery method", emptyOr(data.delivery.method)],
    ["Payment terms", "Due on receipt"],
  ];
  if (data.dueDate) {
    meta.push(["Due date", data.dueDate]);
  }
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
  value(emptyOr(data.customer.name), left + 2, y + 5, 9);
  const addressParts = [data.customer.address, data.customer.deliveryAddress && `Delivery: ${data.customer.deliveryAddress}`].filter(Boolean);
  const address = addressParts.length > 0 ? addressParts.join("\n") : "";
  pdf.setFont(sansFamily, "normal"); pdf.setFontSize(8); pdf.setTextColor(...muted);
  const addressLines = pdf.splitTextToSize(address, 82);
  if (addressLines[0]) pdf.text(addressLines, left + 2, y + 10);
  const detailX = left + 94;
  label("Contact person", detailX, y);
  value(emptyOr(data.customer.contact), detailX, y + 5, 8);
  label("Telephone", detailX, y + 12);
  value(emptyOr(data.customer.phone), detailX, y + 17, 8);
  let detailBottom = y + 17;
  if (data.customer.email) { label("Email", detailX, y + 24); value(data.customer.email, detailX, y + 29, 8); detailBottom = y + 29; }
  if (data.customer.tin) { label("TIN / VAT", detailX, detailBottom + 7); value(data.customer.tin, detailX, detailBottom + 12, 8); detailBottom += 12; }
  if (data.customer.registration) { label("Registration", detailX, detailBottom + 7); value(data.customer.registration, detailX, detailBottom + 12, 8); detailBottom += 12; }
  label("Vehicle / engine", detailX, detailBottom + 7);
  value(emptyOr(data.customer.vehicle), detailX, detailBottom + 12, 8);
  y += Math.max(addressLines.length * 4 + 12, detailBottom - y + 17) + 6;

  const tableHeader = () => {
    pdf.setFillColor(234, 244, 255);
    pdf.rect(left, y, right - left, 8, "F");
    pdf.setFont(sansFamily, "bold"); pdf.setFontSize(6.2); pdf.setTextColor(...navy);
    const isAuto = data.documentKind === "automobile_works";
    const columns: [string, number, "left" | "right"][] = isAuto
      ? [["#", left + 2, "left"], ["LINE TYPE", left + 10, "left"], ["WORK / PART DESCRIPTION", left + 34, "left"], ["UNIT", left + 112, "left"], ["QTY / HRS", left + 130, "right"], ["RATE", left + 151, "right"], ["LINE TOTAL", right - 2, "right"]]
      : [["#", left + 2, "left"], ["PART NO. / SKU", left + 10, "left"], ["PRODUCT DESCRIPTION / SPECIFICATION", left + 39, "left"], ["UNIT", left + 112, "left"], ["QTY", left + 130, "right"], ["UNIT PRICE", left + 151, "right"], ["LINE TOTAL", right - 2, "right"]];
    columns.forEach(([text, x, align]) => pdf.text(text, x, y + 5.3, { align }));
    y += 8;
  };
  tableHeader();
  for (const [index, line] of data.lines.entries()) {
    const description = pdf.splitTextToSize(emptyOr(line.description), 70);
    const rowHeight = Math.max(8, description.length * 3.4 + 3);
    ensure(rowHeight + 1);
    if (y === 19.05) tableHeader();
    pdf.setDrawColor(232, 237, 240); pdf.setLineWidth(0.2); pdf.line(left, y + rowHeight, right, y + rowHeight);
    pdf.setFont(sansFamily, "normal"); pdf.setFontSize(7); pdf.setTextColor(...muted);
    const isAuto = data.documentKind === "automobile_works";
    pdf.text(String(index + 1), left + 2, y + 5);
    const firstCol = isAuto ? (line.lineKind || "part").replace(/_/g, " ").toUpperCase() : emptyOr(line.sku);
    pdf.text(pdf.splitTextToSize(firstCol, 22)[0], left + 10, y + 5);
    const descX = isAuto ? left + 34 : left + 39;
    pdf.text(description.slice(0, Math.max(1, Math.floor((rowHeight - 2) / 3.4))), descX, y + 4.5);
    pdf.text(emptyOr(line.unit, "Each"), left + 112, y + 5);
    pdf.text(String(line.quantity || 0), left + 130, y + 5, { align: "right" });
    pdf.text(money(line.unitPrice), left + 151, y + 5, { align: "right" });
    pdf.setFont(sansFamily, "bold"); pdf.setTextColor(...ink);
    pdf.text(money(Number(line.quantity) * Number(line.unitPrice)), right - 2, y + 5, { align: "right" });
    y += rowHeight;
  }

  if (data.documentKind === "automobile_works") {
    ensure(30);
    band("Vehicle & work details", y, navy);
    y += 12;
    label("Vehicle / engine", left + 2, y);
    value(emptyOr(data.customer.vehicle), left + 2, y + 5, 8);
    label("Registration", left + 94, y);
    value(emptyOr(data.customer.registration), left + 94, y + 5, 8);
    y += 16;
    label("Workmanship warranty", left + 2, y);
    value(emptyOr(data.notes).slice(0, 40) || "As agreed", left + 2, y + 5, 8);
    y += 14;
    pdf.setFont(sansFamily, "bold"); pdf.setFontSize(8); pdf.setTextColor(...ink);
    pdf.text("Signatures:", left + 2, y);
    y += 8;
    pdf.setFont(sansFamily, "normal"); pdf.setFontSize(8); pdf.setTextColor(...muted);
    pdf.text("Customer: ____________________     Mechanic: ____________________     Date: __________", left + 2, y);
    y += 10;
  }

  ensure(74);
  y += 6;
  label("Order notes / product compatibility", left + 2, y);
  pdf.setFont(sansFamily, "normal"); pdf.setFontSize(8); pdf.setTextColor(...muted);
  const notesText = emptyOr(data.notes);
  if (notesText) pdf.text(pdf.splitTextToSize(notesText, 78).slice(0, 6), left + 2, y + 6);
  const totalsX = left + 92;
  const totals = [["Items subtotal", data.subtotal], ["Delivery", data.delivery.amount], ["Tax (if applicable)", data.tax], ["Invoice total", data.total], [data.type === "receipt" ? "Amount received" : "Amount paid", data.type === "receipt" ? Number(data.payments[0]?.amount ?? 0) : data.paid], ["Balance due", data.balance]] as const;
  totals.forEach(([name, amount], index) => {
    const top = y + index * 7;
    if (index === 3) { pdf.setFillColor(230, 243, 243); pdf.rect(totalsX - 1, top - 5, right - totalsX + 1, 7, "F"); }
    if (index === 5) { pdf.setFillColor(255, 242, 213); pdf.rect(totalsX - 1, top - 5, right - totalsX + 1, 7, "F"); }
    pdf.setFont(sansFamily, index === 3 || index === 5 ? "bold" : "normal"); pdf.setFontSize(8); pdf.setTextColor(...(index === 3 ? teal : index === 5 ? [102, 79, 36] as [number, number, number] : muted));
    pdf.text(name.toUpperCase(), totalsX + 2, top);
    pdf.text(money(Number(amount)), right - 2, top, { align: "right" });
  });
  y += 43;
  band(data.type === "receipt" ? "Payment receipt details" : "Payment information", y, teal);
  y += 12;
  if (data.type === "receipt") {
    pdf.setFont(sansFamily, "normal"); pdf.setFontSize(8); pdf.setTextColor(...muted);
    const receivedBy = data.salesRep || "Sales Representative";
    const payMethod = data.payments[0]?.method || data.paymentMethod;
    const payRef = data.payments[0]?.reference || data.paymentReference;
    pdf.text(`Received by: ${receivedBy}     Payment method: ${emptyOr(payMethod)}`, left + 2, y);
    pdf.text(`Reference: ${emptyOr(payRef)}`, left + 2, y + 5);
    y += 10;
  }
  pdf.setFont(sansFamily, "bold"); pdf.setFontSize(8); pdf.setTextColor(...ink);
  pdf.text("STANBIC BANK  ·  HEAD OFFICE BRANCH", left + 2, y);
  pdf.setFont(sansFamily, "normal"); pdf.setFontSize(8); pdf.setTextColor(...muted);
  pdf.text("Account name: Raymond Gray Limited  ·  Account number: 9040001776511", left + 2, y + 5);
  pdf.text("Bank transfer or cheque payable to Raymond Gray Limited.", left + 2, y + 10);
  if (isProForma) {
    y += 20;
    pdf.setFillColor(255, 248, 233);
    pdf.setDrawColor(234, 213, 173);
    pdf.rect(left, y - 4, right - left, 9, "FD");
    pdf.setFont(sansFamily, "bold"); pdf.setFontSize(7); pdf.setTextColor(128, 100, 38);
    pdf.text("PRO FORMA — PAYMENT HAS NOT BEEN RECEIVED. ISSUE THIS INVOICE AFTER CONFIRMING THE SALE.", left + 3, y + 1.5, { maxWidth: right - left - 6 });
  }
  footer();
  return pdf.output("blob");
}
