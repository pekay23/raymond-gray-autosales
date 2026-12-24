// Private production preflight only until owner approval and validated exact schema + source credential continuity.
import { Client } from "pg";
import { getToken } from "next-auth/jwt";
// @ts-expect-error OpenNext generates this module after TypeScript validation
import handler from "./.open-next/worker.js";
import { withCloudflareRequestScope } from "./lib/cloudflare-request-scope";
const host="autosales.raymond-gray.org",origin="https://"+host;
type Env=Record<string,unknown>&{AUTH_SECRET?:string;DATABASE_URL?:string;PREFLIGHT_TOKEN?:string;ASSETS:{fetch(request:Request):Promise<Response>}};
type Context={waitUntil(promise:Promise<unknown>):void};
const denied=(status=404)=>new Response(null,{status,headers:{"cache-control":"private, no-store"}});
function productionConfig(env:Env){
 if(env.RG_RUNTIME!=="cloudflare"||env.RG_AUTOSALES_AUTH_SERVICE!=="production"||env.RG_AUTOSALES_FIXTURE||env.RG_AUTOSALES_FIXTURE_SUBJECTS||env.STAGING_ACCESS_TOKEN||env.OIDC_AUTH_STAGE_GATE_TOKEN||env.AUTH_IDENTITY||!env.AUTH_PRODUCTION||env.AUTH_URL!==origin||env.NEXTAUTH_URL!==origin||env.OIDC_ISSUER!=="https://auth.raymond-gray.org/api/auth"||env.OIDC_CLIENT_ID!=="WeeDmZXFjbTitptScAYKOEkFfAEDONsD"||!env.OIDC_CLIENT_SECRET||!env.AUTH_SECRET||!env.DATABASE_URL)return false;
 const u=new URL(env.DATABASE_URL);
 return u.hostname==="ep-tiny-dew-zaq69spq.c-2.eu-west-2.aws.neon.tech"&&u.username==="autosales_app"&&u.pathname==="/neondb";
}
async function preflight(request:Request,env:Env) {
 const token=request.headers.get("x-rg-preflight-token");if(!token||!env.PREFLIGHT_TOKEN||token.length>256)return denied();
 const enc=new TextEncoder(),[a,b]=await Promise.all([crypto.subtle.digest("SHA-256",enc.encode(token)),crypto.subtle.digest("SHA-256",enc.encode(env.PREFLIGHT_TOKEN))]);let mismatch=0;for(let i=0;i<32;i++)mismatch|=new Uint8Array(a)[i]^new Uint8Array(b)[i];if(mismatch)return denied();
 const uri=new URL(env.DATABASE_URL!);uri.searchParams.set("sslmode","verify-full");const c=new Client({connectionString:uri.href,ssl:{rejectUnauthorized:true},connectionTimeoutMillis:10000,query_timeout:10000});
 try{await c.connect();await c.query("BEGIN READ ONLY");const r=(await c.query("SELECT current_user as role,current_database() as database,(SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='receipts' AND column_name='version')::int AS version_column,(SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_name='audit_log')::int AS audit_table")).rows[0];await c.query("ROLLBACK");if(r.role!=='autosales_app'||r.database!=='neondb'||r.version_column!==1||r.audit_table!==1)return denied(503);return Response.json({ok:true,scope:r},{headers:{"cache-control":"no-store"}})}catch{return denied(503)}finally{await c.end().catch(()=>{})}
}
const worker = {async fetch(request:Request,env:Env,ctx:Context){
 const u=new URL(request.url);try{if(u.hostname!==host||u.protocol!=="https:")return denied();if(!productionConfig(env))return denied(503)}catch{return denied(503)}
 const pathname=u.pathname,mode=env.RG_AUTOSALES_RELEASE_STATE;
 if(mode!=="private-preflight"&&mode!=="live")return denied(503);
 if(pathname==="/__migration_preflight")return mode==="private-preflight"&&request.method==="GET"?preflight(request,env):denied();
 const asset=pathname.startsWith("/_next/static/")||pathname==="/_next/image"||/\.(?:webp|png|svg|jpg|jpeg|avif|ico|woff2?|ttf|css|js)$/.test(pathname);
 const authRoute=/^\/api\/auth\/(?:session|csrf|providers|signin|signout|signin\/raymond-gray|callback\/raymond-gray|error)$/.test(pathname);
 if(!asset&&!authRoute&&pathname!=="/"&&pathname!=="/login")return denied();
 if(mode==="private-preflight"&&(!["GET","HEAD"].includes(request.method)||request.headers.has("cookie")||request.headers.has("authorization")||pathname==="/"||authRoute&&pathname!=="/api/auth/session"))return denied(405);
 if(!["GET","HEAD"].includes(request.method)&&!(request.method==="POST"&&(authRoute||pathname==="/"||pathname==="/login")))return denied(405);
 if(mode==="live"&&(pathname==="/"||pathname==="/login")){
  const cookieName="__Secure-authjs.session-token",cookie=request.headers.get("cookie")||"";
  const session=await getToken({req:{headers:new Headers({cookie})},secret:env.AUTH_SECRET!,cookieName,salt:cookieName,secureCookie:true});
  const approved=typeof session?.subject==="string"&&session.subject.length>0;
  if(pathname==="/"&&!approved)return request.method==="POST"?denied(401):Response.redirect(origin+"/login",307);
  if(pathname==="/login"&&approved&&request.method==="GET")return Response.redirect(origin,307);
 }
 return withCloudflareRequestScope(async()=>{const staticAsset=asset&&pathname!=="/_next/image"?await env.ASSETS.fetch(request.clone()):null;
 const result:Response=staticAsset&&staticAsset.status!==404?staticAsset:await handler.fetch(request,env,ctx);const headers=new Headers(result.headers);headers.set("cache-control","private, no-store");return new Response(result.body,{status:result.status,statusText:result.statusText,headers});},p=>ctx.waitUntil(p));
}};

export default worker;
