export function calculateTotals(lines, deliveryAmount, amountPaid) {
  const round = (amount) => Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
  const subtotal = round(lines.reduce((sum, line) => sum + round(Number(line.quantity) * Number(line.unitPrice)), 0));
  const total = round(subtotal + Number(deliveryAmount));
  const paid = round(Number(amountPaid));
  return { subtotal, total, balance: round(total - paid) };
}

// Monetary rounding to 2 decimals (half-up via epsilon), suitable for GHS pesewas.
export function roundMoney(amount) {
  return Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
}

// Line amount supports consumable (qty * unitPrice) and labour (hours * rate).
export function calculateLineAmount(line) {
  if (!line) return 0;
  const kind = line.lineKind || line.kind;
  if (kind === "labor" || kind === "workmanship" || kind === "body_work" || kind === "spraying") {
    const hours = Number(line.hours ?? line.quantity ?? 0);
    const rate = Number(line.rate ?? line.unitPrice ?? 0);
    return roundMoney(hours * rate);
  }
  return roundMoney(Number(line.quantity) * Number(line.unitPrice));
}

// Subtotals grouped by line kind, for automobile-related invoices.
export function calculateKindSubtotals(lines) {
  const groups = { spare_part: 0, body_work: 0, spraying: 0, workmanship: 0, labor: 0, other: 0 };
  for (const line of lines || []) {
    const kind = line.lineKind || line.kind || "other";
    const key = Object.prototype.hasOwnProperty.call(groups, kind) ? kind : "other";
    groups[key] = roundMoney(groups[key] + calculateLineAmount(line));
  }
  const total = roundMoney(Object.values(groups).reduce((a, b) => a + b, 0));
  return { ...groups, total };
}

// Server-side recalculation: ignores client-supplied totals, recomputes from lines.
export function recalculateInvoice(lines, deliveryAmount, tax, amountPaid) {
  const subtotal = roundMoney((lines || []).reduce((sum, line) => sum + calculateLineAmount(line), 0));
  const delivery = roundMoney(Number(deliveryAmount) || 0);
  const taxAmount = roundMoney(Number(tax) || 0);
  const total = roundMoney(subtotal + delivery + taxAmount);
  const paid = roundMoney(Number(amountPaid) || 0);
  return { subtotal, total, balance: roundMoney(total - paid) };
}
