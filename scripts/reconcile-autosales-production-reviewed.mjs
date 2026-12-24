// Operator-only. Default checks exact production metadata. --apply requires explicit owner
// approval of 005 and coordinated maintenance window. Never apply automatically at startup.
import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {Client} from 'pg';
const url=new URL(readFileSync(0,'utf8').trim());
assert.equal(url.hostname,'ep-tiny-dew-zaq69spq.c-2.eu-west-2.aws.neon.tech');assert.equal(url.username,'neondb_owner');assert.equal(url.pathname,'/neondb');url.searchParams.set('sslmode','verify-full');
const apply=process.argv.includes('--apply');const approvalid=process.env.RG_AUTOSALES_MIGRATION_APPROVAL_ID;
if(apply&&(!approvalid||!/^Sentinel_[a-f0-9]{32}$/.test(approvalid)||!process.env.RG_AUTOSALES_MIGRATION_RECEIPT_PATH))throw Error('Explicit owner approval reference and metadata checkpoint path required');
const c=new Client({connectionString:url.href,ssl:{rejectUnauthorized:true},connectionTimeoutMillis:15000,query_timeout:45000});await c.connect();
try{
 await c.query('BEGIN READ ONLY');
 const scope=(await c.query('SELECT current_user AS role,current_database() AS database,current_schema() AS schema')).rows[0];assert.deepEqual(scope,{role:'neondb_owner',database:'neondb',schema:'public'});
 const before=(await c.query("SELECT now()::text AS timestamp,pg_current_wal_lsn()::text AS lsn,(SELECT count(*)::int FROM receipts) AS receipts,(SELECT count(*)::int FROM receipt_payments) AS payments,(SELECT count(*)::int FROM information_schema.columns WHERE table_schema='public' AND table_name='receipts' AND column_name='version') AS version_column,(SELECT count(*)::int FROM information_schema.tables WHERE table_schema='public' AND table_name='audit_log') AS audit_table")).rows[0];await c.query('ROLLBACK');
 assert.equal(before.receipts,4,'Receipt count differs from reviewed aggregate, re-review before any change');assert.equal(before.version_column,0);assert.equal(before.audit_table,0);
 if(!apply){console.log('Exact legacy production preflight metadata only:',before);}else{
 writeFileSync(process.env.RG_AUTOSALES_MIGRATION_RECEIPT_PATH,JSON.stringify({approvalId:approvalid,before,project:'quiet-tooth-92052391',branch:'br-square-frost-zaguxpdu'}),{mode:0o600,flag:'wx'});
 const sql=readFileSync(new URL('../db/005_legacy_003_004_reconciliation.sql',import.meta.url),'utf8');
 // Execute reviewed 005 inside a single transaction. Verify pre-existing data and
 // sequence states in-memory before commit; no row or digest is logged.
 const lockMarker='LOCK TABLE public.receipts,public.receipt_payments IN ACCESS EXCLUSIVE MODE;';
 assert.equal(sql.split(lockMarker).length,2);assert.ok(sql.trimEnd().endsWith('COMMIT;'));
 const [prefix,body]=sql.split(lockMarker);
 await c.query(prefix+lockMarker);
 const fingerprint=async()=> (await c.query(`SELECT
 (SELECT count(*)::int FROM public.receipts) AS receipts,
 (SELECT count(*)::int FROM public.receipt_payments) AS payments,
 (SELECT md5(coalesce(string_agg(md5((to_jsonb(r)-'version')::text),'' ORDER BY id),'')) FROM public.receipts r) AS receipt_digest,
 (SELECT md5(coalesce(string_agg(md5(to_jsonb(p)::text),'' ORDER BY id),'')) FROM public.receipt_payments p) AS payment_digest,
 (SELECT jsonb_build_array(last_value,is_called) FROM public.autosales_invoice_number_seq) AS invoice_sequence,
 (SELECT jsonb_build_array(last_value,is_called) FROM public.autosales_receipt_number_seq) AS receipt_sequence`)).rows[0];
 const original=await fingerprint();assert.equal(original.receipts,before.receipts);assert.equal(original.payments,before.payments);
 await c.query(body.trimEnd().slice(0,-'COMMIT;'.length));
 if(JSON.stringify(await fingerprint())!==JSON.stringify(original))throw Error('Legacy field or sequence changed; abort before commit');
 await c.query('COMMIT');
 await c.query('BEGIN READ ONLY');const after=(await c.query("SELECT now()::text AS timestamp,(SELECT count(*)::int FROM receipts) AS receipts,(SELECT count(*)::int FROM receipt_payments) AS payments,(SELECT count(*)::int FROM audit_log) AS audit_events,(SELECT count(*)::int FROM receipts WHERE version=1) AS initialized_versions,has_table_privilege('autosales_app','public.audit_log','INSERT') AS audit_insert,has_table_privilege('autosales_app','public.audit_log','UPDATE') AS audit_update,has_table_privilege('autosales_app','public.audit_log','DELETE') AS audit_delete")).rows[0];await c.query('ROLLBACK');
 assert.equal(after.receipts,before.receipts);assert.equal(after.payments,before.payments);assert.equal(after.audit_events,0);assert.equal(after.initialized_versions,before.receipts);assert.equal(after.audit_insert,true);assert.equal(after.audit_update,false);assert.equal(after.audit_delete,false);
 writeFileSync(process.env.RG_AUTOSALES_MIGRATION_RECEIPT_PATH,JSON.stringify({approvalId:approvalid,before,after,project:'quiet-tooth-92052391',branch:'br-square-frost-zaguxpdu'}),{mode:0o600});console.log('Approved additive schema reconciliation committed and aggregate counts preserved; exact append-only audit privileges verified.',after);}
}catch(e){await c.query('ROLLBACK').catch(()=>{});console.error('Production reconciliation stopped:',e.code||e.name);process.exitCode=1}finally{await c.end()}
