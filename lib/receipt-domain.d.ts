export function calculateTotals(lines: Array<{ quantity: number; unitPrice: number }>, deliveryAmount: number, amountPaid: number): { subtotal: number; total: number; balance: number };
export function roundMoney(amount: number): number;
export function calculateLineAmount(line: { quantity?: number; unitPrice?: number; hours?: number; rate?: number; lineKind?: string; kind?: string }): number;
export function calculateKindSubtotals(lines: Array<{ quantity?: number; unitPrice?: number; hours?: number; rate?: number; lineKind?: string; kind?: string }>): { spare_part: number; body_work: number; spraying: number; workmanship: number; labor: number; other: number; total: number };
export function recalculateInvoice(lines: Array<{ quantity?: number; unitPrice?: number; hours?: number; rate?: number; lineKind?: string; kind?: string }>, deliveryAmount: number, tax: number, amountPaid: number): { subtotal: number; total: number; balance: number };
