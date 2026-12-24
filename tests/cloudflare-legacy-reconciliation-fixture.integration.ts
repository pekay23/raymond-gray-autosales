import {test,expect} from 'bun:test';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';
if(!process.env.RG_FIXTURE_AUTH_PACKAGE)throw Error('Local fixture dependency path required');
const {PGlite}=createRequire(process.env.RG_FIXTURE_AUTH_PACKAGE)('@electric-sql/pglite');
const sql=async(name:string)=>readFile(new URL('../db/'+name,import.meta.url),'utf8');
async function apply(db:{exec:(sql:string)=>Promise<unknown>},files:string[]){for(const f of files)await db.exec(await sql(f))}
const baseline=['001_receipts.sql','002_document_kind.sql'];
test('legacy 001/002 with four synthetic receipts reconciles atomically to exact 003/004 final schema, preserving rows and sequence state',async()=>{
const legacy=await PGlite.create(),current=await PGlite.create(),invalid=await PGlite.create();try{
 await apply(legacy,baseline);
 await legacy.exec("CREATE ROLE autosales_app; GRANT USAGE ON SCHEMA public TO autosales_app; GRANT SELECT,INSERT,UPDATE,DELETE ON public.receipts,public.receipt_payments TO autosales_app; GRANT SELECT,USAGE ON SEQUENCE public.autosales_invoice_number_seq,public.autosales_receipt_number_seq TO autosales_app; ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO autosales_app;");
 await apply(current,[...baseline,'003_optimistic_locking_and_constraints.sql','004_receipt_payment_state.sql']);await apply(invalid,baseline);
 const fixture=`insert into receipts (created_by_subject,status,document_number,receipt_number,issued_at,issued_by_subject,document_date,customer,lines,payment) values
 ('synthetic','draft',null,null,null,null,CURRENT_DATE,'{}','[]','{"amountPaid":20}'),
 ('synthetic','issued','SYN-1',null,now(),'synthetic',CURRENT_DATE,'{}','[]','{"amountPaid":0}'),
 ('synthetic','issued','SYN-2','R-SYN-2',now(),'synthetic',CURRENT_DATE,'{}','[]','{"amountPaid":50}'),
 ('synthetic','paid','SYN-3','R-SYN-3',now(),'synthetic',CURRENT_DATE,'{}','[]','{"amountPaid":100}')`;
 await legacy.exec(fixture);await legacy.query("select nextval('autosales_invoice_number_seq'),nextval('autosales_receipt_number_seq')");
 const before=(await legacy.query('select to_jsonb(r) as row from receipts r order by id')).rows;
 await apply(legacy,['005_legacy_003_004_reconciliation.sql']);const after=(await legacy.query("select to_jsonb(r)-'version' as row from receipts r order by id")).rows;expect(after).toEqual(before);
 expect((await legacy.query('select count(*)::int as n from receipts where version=1')).rows[0].n).toBe(4);
 expect((await legacy.query('select count(*)::int as n from audit_log')).rows[0].n).toBe(0);
 const seq=(await legacy.query("select nextval('autosales_invoice_number_seq')::int as invoice,nextval('autosales_receipt_number_seq')::int as receipt")).rows[0];expect(seq).toEqual({invoice:2,receipt:2});
 // Final schema parity compares column definitions and named constraints; index names separately.
 for(const query of [
 "select table_name,column_name,data_type,is_nullable,column_default from information_schema.columns where table_schema='public' and table_name in ('receipts','receipt_payments','audit_log') order by table_name,column_name",
 "select conname,pg_get_constraintdef(oid) as definition from pg_constraint where conrelid in ('receipts'::regclass,'receipt_payments'::regclass,'audit_log'::regclass) order by conname",
 "select tablename,indexname,indexdef from pg_indexes where schemaname='public' and tablename in ('receipts','receipt_payments','audit_log') order by tablename,indexname"
 ])expect((await legacy.query(query)).rows).toEqual((await current.query(query)).rows);
 // Exact runtime role can append/read new audit entries, but cannot alter or delete them.
 await legacy.exec('SET ROLE autosales_app');
 expect((await legacy.query("select count(*)::int as n from audit_log")).rows[0].n).toBe(0);
 await legacy.query("insert into audit_log(subject,action,entity_type,entity_id) values ('synthetic','CREATE','receipt',gen_random_uuid())");
 expect((await legacy.query("select count(*)::int as n from audit_log")).rows[0].n).toBe(1);
 await expect(legacy.query("update audit_log set action='BAD'")).rejects.toThrow('permission denied');
 await expect(legacy.query("delete from audit_log")).rejects.toThrow('permission denied');
 await expect(legacy.query("truncate audit_log")).rejects.toThrow('permission denied');
 expect((await legacy.query("update receipts set version=version+1 where status='draft' returning version")).rows[0].version).toBe(2);
 await legacy.exec('RESET ROLE');
 // Invalid historical receipt must abort without partial new objects.
 await invalid.exec("insert into receipts (created_by_subject,status,document_date,customer,lines,payment) values ('synthetic','paid',CURRENT_DATE,'{}','[]','{\"amountPaid\":0}')");
 await expect(apply(invalid,['005_legacy_003_004_reconciliation.sql'])).rejects.toThrow('invariant');await invalid.exec('ROLLBACK');
 expect((await invalid.query("select count(*)::int as n from information_schema.columns where table_name='receipts' and column_name='version'")).rows[0].n).toBe(0);
 expect((await invalid.query("select count(*)::int as n from information_schema.tables where table_name='audit_log'")).rows[0].n).toBe(0);
}finally{await legacy.close();await current.close();await invalid.close()}
},{timeout:60000});
