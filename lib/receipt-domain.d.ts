export function calculateTotals(lines: Array<{ quantity: number; unitPrice: number }>, deliveryAmount: number, amountPaid: number): { subtotal: number; total: number; balance: number };
export function isApprovedSubject(subject: string | undefined, allowlist: Set<string>): boolean;
