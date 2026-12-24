import { signIn, auth } from "@/auth";
import { redirect } from "next/navigation";
import Image from "next/image";
import LoginButton from "@/components/LoginButton";

const isDev = process.env.NODE_ENV === "development" && process.env.RG_RUNTIME !== "cloudflare";
const providerId = isDev ? "dev-bypass" : "raymond-gray";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await auth()) redirect("/");
  const { error } = await searchParams;
  const message = error === "AccessDenied"
    ? "Your account is not enrolled for Auto Sales. Contact your administrator."
    : error
      ? "Sign-in could not be completed. Please try again. If the problem continues, contact your administrator."
      : undefined;
  return <main id="main-content" className="login-page">
    <div className="login-visual" aria-hidden="true"><div className="login-grid"/><div className="visual-mark">RG<span>.</span></div><div className="visual-copy"><p className="eyebrow">RAYMOND GRAY LIMITED</p><h1>Parts that move<br/>your business forward.</h1><p>Automotive parts · filters · lubricants · consumables</p></div><div className="visual-foot"><span>ACCRA, GHANA</span><span>EST. RAYMOND GRAY</span></div></div>
    <div className="login-panel"><div className="login-inner"><Image className="brand-logo" src="/raymond-gray-wordmark.png" alt="Raymond Gray" width={200} height={60} unoptimized /><p className="eyebrow">AUTO SALES OPERATIONS</p><h2>Welcome back</h2><p className="muted">{isDev ? "Development mode — bypassing OIDC" : "Sign in with your Raymond Gray account to continue."}</p>
      {message && <div className="alert" role="alert">{message}</div>}
      <form action={async () => { "use server"; await signIn(providerId, { redirectTo: "/" }); }}><LoginButton label={isDev ? "Continue as Dev User" : "Continue with Raymond Gray"} /></form>
      <p className="login-help">{isDev ? "Auto-signs in as development user." : "Internal access only. Accounts are managed by your administrator."}</p><div className="login-bottom">SECURE STAFF ACCESS <span>·</span> RAYMOND-GRAY.ORG</div></div></div>
  </main>;
}
