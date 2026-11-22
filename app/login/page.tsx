import { signIn, auth } from "@/auth";
import { redirect } from "next/navigation";
import Image from "next/image";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await auth()) redirect("/");
  const { error } = await searchParams;
  return <main className="login-page">
    <div className="login-visual" aria-hidden="true"><div className="login-grid"/><div className="visual-mark">RG<span>.</span></div><div className="visual-copy"><p className="eyebrow">RAYMOND GRAY LIMITED</p><h1>Parts that move<br/>your business forward.</h1><p>Automotive parts · filters · lubricants · consumables</p></div><div className="visual-foot"><span>ACCRA, GHANA</span><span>EST. RAYMOND GRAY</span></div></div>
    <div className="login-panel"><div className="login-inner"><Image className="brand-logo" src="/raymond-gray-wordmark.png" alt="Raymond Gray" width={200} height={60} /><p className="eyebrow">AUTO SALES OPERATIONS</p><h2>Welcome back</h2><p className="muted">Sign in with your Raymond Gray account to continue.</p>
      {error && <div className="alert" role="alert">Your account could not be approved for Auto Sales. Contact your administrator.</div>}
      <form action={async () => { "use server"; await signIn("raymond-gray", { redirectTo: "/" }); }}><button className="primary-button login-button" type="submit">Continue with Raymond Gray <span aria-hidden="true">↗</span></button></form>
      <p className="login-help">Internal access only. Accounts are managed by your administrator.</p><div className="login-bottom">SECURE STAFF ACCESS <span>·</span> RAYMOND-GRAY.ORG</div></div></div>
  </main>;
}
