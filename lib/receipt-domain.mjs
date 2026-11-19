export function calculateTotals(lines, deliveryAmount, amountPaid) {
  const round = (amount) => Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
  const subtotal = round(lines.reduce((sum, line) => sum + round(Number(line.quantity) * Number(line.unitPrice)), 0));
  const total = round(subtotal + Number(deliveryAmount));
  const paid = round(Number(amountPaid));
  return { subtotal, total, balance: round(total - paid) };
}

export function isApprovedSubject(subject, allowlist) {
  return typeof subject === "string" && allowlist.has(subject);
}
