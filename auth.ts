import NextAuth from "next-auth";
import type { JWT } from "next-auth/jwt";
import type { User } from "next-auth";

const issuer = process.env.OIDC_ISSUER ?? "https://auth.raymond-gray.org/api/auth";
const isDev = process.env.NODE_ENV === "development";

const devUser: User & { subject: string } = {
  id: "dev-user",
  name: "Dev User",
  email: "dev@local.raymond-gray.org",
  subject: "dev-subject-123",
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
      }],
  callbacks: {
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
