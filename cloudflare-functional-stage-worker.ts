// Private synthetic-only stage. No production users or invoices; no previews.
// @ts-expect-error OpenNext generates this module after TypeScript validation
import handler from "./.open-next/worker.js";
import { getToken } from "next-auth/jwt";
import { withCloudflareRequestScope } from "./lib/cloudflare-request-scope";
type Env=Record<string,unknown>&{STAGING_ACCESS_TOKEN?:string;AUTH_SECRET?:string;NEXTAUTH_SECRET?:string;DATABASE_URL?:string;RG_AUTOSALES_FIXTURE_SUBJECTS?:string;ASSETS:{fetch(request:Request):Promise<Response>}};
type Context={waitUntil(promise:Promise<unknown>):void};
const host="raymond-gray-autosales-staging.mazisiparkes.workers.dev";
const denied=(status=404)=>new Response(null,{status,headers:{"cache-control":"no-store","x-robots-tag":"noindex, nofollow"}});
const redirect=(path:string)=>new Response(null,{status:307,headers:{location:"https://"+host+path,"cache-control":"no-store","x-robots-tag":"noindex, nofollow"}});
function stageConfig(env:Env){
 if(env.RG_RUNTIME!=="cloudflare"||env.RG_AUTOSALES_FIXTURE!=="approved-empty-project"||env.AUTH_URL!=="https://"+host||env.NEXTAUTH_URL!=="https://"+host||env.OIDC_ISSUER!=="https://raymond-gray-auth-staging.mazisiparkes.workers.dev/api/auth"||env.OIDC_CLIENT_ID!=="cloudflare-autosales-fixture"||!env.OIDC_CLIENT_SECRET||!env.OIDC_AUTH_STAGE_GATE_TOKEN||!env.AUTH_IDENTITY||!env.AUTH_SECRET||env.AUTH_SECRET!==env.NEXTAUTH_SECRET||!env.DATABASE_URL||!env.RG_AUTOSALES_FIXTURE_SUBJECTS||env.RG_AUTOSALES_FIXTURE_SUBJECTS.split(",").length!==2)return false;
 const u=new URL(env.DATABASE_URL);
 return u.hostname==="ep-fragrant-dust-bjeauiau.c-3.eu-west-2.aws.neon.tech"&&u.username==="rg_autosales_fixture_runtime"&&u.pathname==="/autosales_fixture";
}
const worker = {async fetch(request:Request,env:Env,ctx:Context){
 const url=new URL(request.url);if(url.hostname!==host||url.protocol!=="https:")return denied();
 const token=request.headers.get("x-rg-staging-token");if(!token||!env.STAGING_ACCESS_TOKEN||token.length>256)return denied();
 const enc=new TextEncoder();const [a,b]=await Promise.all([crypto.subtle.digest("SHA-256",enc.encode(token)),crypto.subtle.digest("SHA-256",enc.encode(env.STAGING_ACCESS_TOKEN))]);let diff=0;const aa=new Uint8Array(a),bb=new Uint8Array(b);for(let i=0;i<aa.length;i++)diff|=aa[i]^bb[i];if(diff)return denied();
 try{if(!stageConfig(env))return denied(503)}catch{return denied(503)}
 const pathname=url.pathname;if(pathname==="/sw.js"||request.headers.get("service-worker")==="script")return denied();
 const authRoute=/^\/api\/auth\/(?:session|csrf|providers|signin|signout|signin\/raymond-gray|callback\/raymond-gray|error)$/.test(pathname);
 const asset=pathname.startsWith("/_next/static/")||pathname==="/_next/image"||/\.(?:webp|png|svg|jpg|jpeg|avif|ico|woff2?|ttf|css|js)$/.test(pathname);
 if(!authRoute&&!asset&&pathname!=="/"&&pathname!=="/login")return denied();
 if(!["GET","HEAD"].includes(request.method)&&!(["POST"].includes(request.method)&&(authRoute||pathname==="/"||pathname==="/login")))return denied(405);
 if(pathname==="/"||pathname==="/login"){
  const cookieName="__Secure-authjs.session-token";const cookie=request.headers.get("cookie")||"";
  const session=await getToken({req:{headers:new Headers({cookie})},secret:env.AUTH_SECRET!,cookieName,salt:cookieName,secureCookie:true});
  const approved=typeof session?.subject==="string"&&env.RG_AUTOSALES_FIXTURE_SUBJECTS!.split(",").includes(session.subject);
  if(pathname==="/"&&!approved)return request.method==="POST"?denied(401):redirect("/login");
  if(pathname==="/login"&&approved&&request.method==="GET")return redirect("/");
 }
 const requestHeaders=new Headers(request.headers);requestHeaders.delete("x-rg-staging-token");
 return withCloudflareRequestScope(async()=>{const clean=new Request(request,{headers:requestHeaders});
 const staticAsset=asset&&pathname!=="/_next/image"?await env.ASSETS.fetch(clean.clone()):null;
 const result:Response=staticAsset&&staticAsset.status!==404?staticAsset:await handler.fetch(clean,env,ctx);const headers=new Headers(result.headers);headers.set("cache-control","private, no-store");headers.set("x-robots-tag","noindex, nofollow");return new Response(result.body,{status:result.status,statusText:result.statusText,headers});},promise=>ctx.waitUntil(promise));
}};

export default worker;
