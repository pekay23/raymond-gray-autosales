import "server-only";
import { Pool } from "pg";
import { isCloudflareRuntime, requestResource } from "./cloudflare-request-scope";
const globalForPool=globalThis as typeof globalThis & {autosalesPool?:Pool};
let nodePool:Pool|undefined;
function createPool(connectionString:string,worker:boolean) {
 const url=new URL(connectionString);
 if(worker){
 if(!["postgres:","postgresql:"].includes(url.protocol))throw Error("Cloudflare PostgreSQL URL required");
 if(process.env.RG_AUTOSALES_FIXTURE && (process.env.RG_AUTOSALES_FIXTURE!=="approved-empty-project"||url.hostname!=="ep-fragrant-dust-bjeauiau.c-3.eu-west-2.aws.neon.tech"||url.username!=="rg_autosales_fixture_runtime"||url.pathname!=="/autosales_fixture"))throw Error("Isolated AutoSales database guard rejected configuration");
 if(process.env.RG_AUTOSALES_RELEASE_STATE && (process.env.RG_AUTOSALES_FIXTURE||url.hostname!=="ep-tiny-dew-zaq69spq.c-2.eu-west-2.aws.neon.tech"||url.username!=="autosales_app"||url.pathname!=="/neondb"))throw Error("Production AutoSales database exact target rejected");
 url.searchParams.set("sslmode","verify-full");
 }
 return new Pool({connectionString:url.href,ssl:worker||process.env.NODE_ENV==="production"?{rejectUnauthorized:true}:undefined,max:5,idleTimeoutMillis:10_000});
}
export function getDb():Pool|undefined {
 const connectionString=process.env.DATABASE_URL;if(!connectionString)return undefined;
 if(isCloudflareRuntime())return requestResource("autosales-db",()=>createPool(connectionString,true),pool=>pool.end());
 if(!nodePool){nodePool=globalForPool.autosalesPool??createPool(connectionString,false);if(process.env.NODE_ENV!=="production")globalForPool.autosalesPool=nodePool;}
 return nodePool;
}
