import NextAuth from "next-auth";
import type { JWT } from "next-auth/jwt";
import { isApprovedSubject } from "@/lib/receipt-domain.mjs";

const issuer = process.env.OIDC_ISSUER ?? "https://auth.raymond-gray.org/api/auth";
const permitted = new Set((process.env.AUTOSALES_ALLOWED_SUBJECTS ?? "").split(",").map((x) => x.trim()).filter(Boolean));

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  providers: [{
    id: "raymond-gray", name: "Raymond Gray", type: "oidc",
    issuer, clientId: process.env.OIDC_CLIENT_ID,
    clientSecret: process.env.OIDC_CLIENT_SECRET,
    authorization: { params: { scope: "openid profile email" } },
    checks: ["pkce", "state", "nonce"],
  }],
  callbacks: {
    async signIn({ profile }) {
      return isApprovedSubject(profile?.sub, permitted);
    },
    async jwt({ token, profile }) {
      if (profile?.sub) (token as JWT & { subject?: string }).subject = profile.sub;
      return token;
    },
    async session({ session, token }) {
      (session as typeof session & { subject?: string }).subject = (token as JWT & { subject?: string }).subject;
      return session;
    },
  },
  pages: { signIn: "/login", error: "/login" },
});
