import { test, expect } from 'bun:test';
import { createReceiptPdf, type ReceiptPdfData } from '../lib/receipt-pdf';
import { loadServerPdfFont } from '../lib/pdf-fonts-server';

const fixture: ReceiptPdfData = {
 type: 'invoice', documentKind: 'consumable', number: 'SYNTHETIC-ONLY', receiptNumber: '', date: '2026-12-23',
 customer: {name:'Synthetic review',contact:'Test',email:'fixture@example.test',phone:'0000000000',address:'Synthetic address',deliveryAddress:'',vehicle:'Synthetic',registration:'',orderRef:'TEST-ONLY'},
 lines:[{sku:'TEST',description:'Synthetic part',unit:'Each',quantity:2,unitPrice:50}],delivery:{method:'Test',amount:0},tax:0,subtotal:100,total:100,paid:0,balance:100,notes:'Synthetic fixture only',status:'draft',paymentMethod:'Test',paymentReference:'',payments:[],
};

test('server PDF embeds DM Sans regular and bold and preserves static font paths', async () => {
 expect(await loadServerPdfFont('/fonts/DM_Sans/DMSans-Pdf-Regular.ttf')).toBeDefined();
 expect(await loadServerPdfFont('/fonts/DM_Sans/DMSans-Pdf-Bold.ttf')).toBeDefined();
 expect(await loadServerPdfFont('/../../not-a-font')).toBeUndefined();
 const pdf=Buffer.from(await (await createReceiptPdf(fixture,loadServerPdfFont)).arrayBuffer()).toString('latin1');
 expect(pdf.startsWith('%PDF-')).toBe(true);
 expect((pdf.match(/\/FontFile2\s+\d+\s+0\s+R/g)??[]).length).toBeGreaterThanOrEqual(2);
 expect((pdf.match(/\/BaseFont \/DMSans/g)??[]).length).toBeGreaterThanOrEqual(2);
});

test('missing or inaccessible font assets safely fall back to built-in fonts', async () => {
 const pdf=Buffer.from(await (await createReceiptPdf(fixture,async()=>undefined)).arrayBuffer()).toString('latin1');
 expect(pdf.startsWith('%PDF-')).toBe(true);
 expect(pdf.includes('/BaseFont /Helvetica')).toBe(true);
 expect(pdf.includes('/BaseFont /DMSans')).toBe(false);
});
