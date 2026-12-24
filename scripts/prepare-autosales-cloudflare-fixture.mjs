import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {Client} from 'pg';
const uri=new URL(readFileSync(0,'utf8').trim());
assert.equal(uri.hostname,'ep-fragrant-dust-bjeauiau.c-3.eu-west-2.aws.neon.tech');assert.equal(uri.username,'autosales_fixture_owner');assert.equal(uri.pathname,'/autosales_fixture');uri.searchParams.set('sslmode','verify-full');
const c=new Client({connectionString:uri.href,ssl:{rejectUnauthorized:true},connectionTimeoutMillis:15000});await c.connect();
try{await c.query('BEGIN');const scope=(await c.query('select current_user as role,current_database() as db,current_schema() as schema')).rows[0];assert.deepEqual(scope,{role:'autosales_fixture_owner',db:'autosales_fixture',schema:'public'});const count=(await c.query("select count(*) as n from pg_tables where schemaname='public'")).rows[0].n;assert.equal(count,'0');
for(const name of ['001_receipts.sql','002_document_kind.sql','003_optimistic_locking_and_constraints.sql','004_receipt_payment_state.sql']){const sql=readFileSync(new URL('../db/'+name,import.meta.url),'utf8').replace(/^BEGIN;\s*$/mi,'').replace(/^COMMIT;\s*$/mi,'');await c.query(sql);}
const schema=(await c.query("select count(*) as n from pg_tables where schemaname='public'")).rows[0].n;assert.equal(schema,'3');await c.query('COMMIT');console.log('Exact newly created isolated fixture database migrated through 001-004; three empty tables, no source data copied.');
}catch(e){await c.query('ROLLBACK');console.error('Fixture migration failed',e.code||e.name);process.exitCode=1}finally{await c.end();}
