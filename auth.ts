import NextAuth, { customFetch } from "next-auth";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { JWT } from "next-auth/jwt";
import type { User } from "next-auth";

const issuer = process.env.OIDC_ISSUER ?? "https://auth.raymond-gray.org/api/auth";
const isDev = process.env.NODE_ENV === "development" && process.env.RG_RUNTIME !== "cloudflare";

const devUser: User & { subject: string } = {
  id: "dev-user",
  name: "Dev User",
  email: "dev@local.raymond-gray.org",
  subject: "dev-subject-123",
};

const fixtureIssuer="https://raymond-gray-auth-staging.mazisiparkes.workers.dev/api/auth";
const stagedAuthFetch: typeof fetch=async(input,init)=>{
 const r=new Request(input,init),u=new URL(r.url),{env}=getCloudflareContext();
 const bindings=env as unknown as {AUTH_IDENTITY?:{fetch(r:Request):Promise<Response>};AUTH_PRODUCTION?:{fetch(r:Request):Promise<Response>};OIDC_AUTH_STAGE_GATE_TOKEN?:string};
 if(process.env.RG_AUTOSALES_AUTH_SERVICE==="production"){
  if(process.env.RG_AUTOSALES_FIXTURE||issuer!=="https://auth.raymond-gray.org/api/auth"||u.origin!=="https://auth.raymond-gray.org"||!u.pathname.startsWith("/api/auth/")||!bindings.AUTH_PRODUCTION||bindings.OIDC_AUTH_STAGE_GATE_TOKEN)throw Error("Production identity binding rejected request");
  return bindings.AUTH_PRODUCTION.fetch(new Request(r,{redirect:"manual"}));
 }
 if(process.env.RG_AUTOSALES_FIXTURE!=="approved-empty-project"||issuer!==fixtureIssuer||u.origin!==new URL(fixtureIssuer).origin||!u.pathname.startsWith("/api/auth/")||!bindings.AUTH_IDENTITY||!bindings.OIDC_AUTH_STAGE_GATE_TOKEN)throw Error("Isolated identity binding rejected request");
 const headers=new Headers(r.headers);headers.set("x-rg-staging-token",bindings.OIDC_AUTH_STAGE_GATE_TOKEN);
 return bindings.AUTH_IDENTITY.fetch(new Request(r,{headers,redirect:"manual"}));
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  providers: isDev
    ? [{
        id: "dev-bypass",
        name: "Development Bypass",
        type: "credentials",
        credentials: {},
        async authorize() {
          return devUser;
        },
      }]
    : [{
        id: "raymond-gray",
        name: "Raymond Gray",
        type: "oidc",
        issuer,
        clientId: process.env.OIDC_CLIENT_ID,
        clientSecret: process.env.OIDC_CLIENT_SECRET,
        authorization: { params: { scope: "openid profile email" } },
        checks: ["pkce", "state", "nonce"],
        ...((process.env.RG_AUTOSALES_FIXTURE||process.env.RG_AUTOSALES_AUTH_SERVICE==="production") ? {[customFetch]:stagedAuthFetch} : {}),
      }],
  callbacks: {
    signIn({profile}) {
      if(!process.env.RG_AUTOSALES_FIXTURE)return true;
      return process.env.RG_AUTOSALES_FIXTURE==="approved-empty-project" && typeof profile?.sub==="string" && (process.env.RG_AUTOSALES_FIXTURE_SUBJECTS||"").split(",").includes(profile.sub);
    },
    authorized({ auth }) { return Boolean((auth as (typeof auth & { subject?:string }) | null)?.subject); },
    async jwt({ token, profile, user }) {
      if (user) {
        (token as JWT & { subject?: string }).subject = (user as User & { subject?: string }).subject;
      }
      if (profile?.sub) {
        (token as JWT & { subject?: string }).subject = profile.sub;
      }
      return token;
    },
    async session({ session, token }) {
      (session as typeof session & { subject?: string }).subject = (token as JWT & { subject?: string }).subject;
      return session;
    },
  },
  pages: { signIn: "/login", error: "/login" },
});
