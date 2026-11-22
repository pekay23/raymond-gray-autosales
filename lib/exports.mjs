const safeText = (value) => {
  const text = String(value ?? "");
  return /^[\s]*[=+@\-]/.test(text) ? `'${text}` : text;
};
const csvCell = (value) => `"${safeText(value).replaceAll('"', '""')}"`;
const xml = (value) => safeText(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function buildInvoiceRows(invoice) {
  const kind = invoice.documentKind || (invoice.document_kind) || "consumable";
  const isAuto = kind === "automobile_works";
  const rows = [
    ["Raymond Gray Limited — Sales Invoice"],
    ["Invoice number", invoice.number || "Unissued draft"],
    ["Invoice date", invoice.date],
    ["Due date", invoice.dueDate || "—"],
    ["Document kind", isAuto ? "Automobile-related" : "Consumable"],
    ["Customer", invoice.customer.name],
    ["Contact person", invoice.customer.contact],
    ["Customer email", invoice.customer.email || "—"],
    ["Telephone", invoice.customer.phone],
    ["TIN / VAT", invoice.customer.tin || "—"],
    ["Customer address", invoice.customer.address],
    ["Delivery address", invoice.customer.deliveryAddress],
    ["Vehicle / engine", invoice.customer.vehicle],
    ["Registration", invoice.customer.registration || "—"],
    ["Order reference", invoice.orderRef || invoice.customer.orderRef],
    ["Receipt number", invoice.receiptNumber || "—"],
    ["Payment method", invoice.paymentMethod || "—"],
    ["Sales representative", invoice.salesRep || "—"],
    [],
    isAuto
      ? ["#", "Line type", "Work / part description", "Unit", "Qty / Hours", "Rate (GHS)", "Line total (GHS)"]
      : ["#", "Part number / SKU", "Product description / specification", "Unit", "Quantity", "Unit price (GHS)", "Line total (GHS)"],
    ...invoice.lines.map((line, index) => isAuto
      ? [index + 1, line.lineKind || line.kind || "part", line.description, line.unit || "Each", line.quantity, Number(line.unitPrice), Number((Number(line.quantity) * Number(line.unitPrice)).toFixed(2))]
      : [index + 1, line.sku, line.description, line.unit, line.quantity, Number(line.unitPrice), Number((Number(line.quantity) * Number(line.unitPrice)).toFixed(2))]),
    [], ["Items subtotal (GHS)", Number(invoice.subtotal)], ["Delivery method", invoice.delivery.method], ["Delivery (GHS)", Number(invoice.delivery.amount)],
    ["Tax (GHS)", Number(invoice.tax || 0)], ["Invoice total (GHS)", Number(invoice.total)], ["Amount paid (GHS)", Number(invoice.paid)], ["Balance due (GHS)", Number(invoice.balance)],
    ...((invoice.payments || []).map((payment) => ["Payment receipt", payment.receipt_number, payment.method, Number(payment.amount), payment.reference])),
    ["Order notes", invoice.notes], ["Document status", invoice.status],
  ];
  return rows;
}

export function toCsv(rows) {
  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function toExcelXml(rows) {
  const body = rows.map((row) => `<Row>${row.map((value) => {
    const numeric = typeof value === "number" && Number.isFinite(value);
    return `<Cell><Data ss:Type="${numeric ? "Number" : "String"}">${numeric ? value : xml(value)}</Data></Cell>`;
  }).join("")}</Row>`).join("");
  return `<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Invoice"><Table>${body}</Table></Worksheet></Workbook>`;
}