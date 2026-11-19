import test from "node:test";
import assert from "node:assert/strict";
import { calculateTotals, isApprovedSubject } from "../lib/receipt-domain.mjs";
import { toCsv, toExcelXml } from "../lib/exports.mjs";

test("receipt totals include quantity, delivery, and amount paid", () => {
  assert.deepEqual(calculateTotals([
    { quantity: 2, unitPrice: 35.5 },
    { quantity: 3, unitPrice: 12 },
  ], 100, 50), { subtotal: 107, total: 207, balance: 157 });
});

test("zero values remain zero and an overpayment remains visible", () => {
  assert.deepEqual(calculateTotals([{ quantity: 1, unitPrice: 0 }], 0, 12), { subtotal: 0, total: 0, balance: -12 });
});

test("money is rounded to two decimal places at line and total level", () => {
  assert.deepEqual(calculateTotals([{ quantity: 3, unitPrice: 0.1 }], 0.2, 0), { subtotal: 0.3, total: 0.5, balance: 0.5 });
});

test("access requires an exact approved OIDC subject", () => {
  const allowed = new Set(["central-subject-123"]);
  assert.equal(isApprovedSubject("central-subject-123", allowed), true);
  assert.equal(isApprovedSubject("other-subject", allowed), false);
  assert.equal(isApprovedSubject(undefined, allowed), false);
});

test("CSV export quotes fields and blocks spreadsheet formula injection", () => {
  const csv = toCsv([["Customer", "Description"], ["Garage, Ltd", "=HYPERLINK(\"https://example.org\")"]]);
  assert.match(csv, /^\uFEFF/);
  assert.match(csv, /"Garage, Ltd"/);
  assert.match(csv, /"'=HYPERLINK/);
});

test("Excel export escapes XML and emits numeric cells as numbers", () => {
  const sheet = toExcelXml([["Part & item", 2.5], ["<filter>", "=1+1"]]);
  assert.match(sheet, /Part &amp; item/);
  assert.match(sheet, /ss:Type="Number">2\.5/);
  assert.match(sheet, /&lt;filter&gt;/);
  assert.match(sheet, /ss:Type="String">'=1\+1/);
});
