// This stage only renders the nonfunctional login UI. Never uses real credentials.
import {readFile,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const config=JSON.parse(await readFile('wrangler.jsonc','utf8'));
if(config.name!=='raymond-gray-autosales-staging'||config.account_id!=='b92155512e8604bae644ef0e55f94749'||config.preview_urls!==false||!config.assets?.run_worker_first)throw Error('Explicit private stage required');
if(new URL(config.vars.DATABASE_URL).hostname!=='127.0.0.1'||config.vars.OIDC_ISSUER!=='https://example.invalid')throw Error('Production connections forbidden in stage build');
const env={PATH:process.env.PATH,HOME:process.env.HOME,BUN_INSTALL_CACHE_DIR:process.env.BUN_INSTALL_CACHE_DIR,NEXT_TELEMETRY_DISABLED:'1',BUILD_FOR_CLOUDFLARE:'1',...config.vars,AUTH_SECRET:'synthetic-build-only-secret-not-a-real-secret-01234567890'};
const result=spawnSync('./node_modules/.bin/opennextjs-cloudflare',['build'],{env,stdio:'inherit'});if(result.status!==0)throw Error('OpenNext stage build failed');
await writeFile('.open-next/cloudflare/next-env.mjs','export const production = {}, development = {}, test = {}\n');
console.log('Private login-stage artifact generated; no deployment performed.');
