import { auth, signOut } from "@/auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { listDrafts } from "./actions";
import InvoiceBuilder from "./invoice-builder";

export default async function Home() {
  const session = await auth();
  if (!session) redirect("/login");
  const drafts = await listDrafts();
  const subject = (session as typeof session & { subject?: string }).subject;
  return <div className="app-shell">
    <header className="topbar"><Link className="brand" href="/"><img src="/raymond-gray-wordmark.png" alt="Raymond Gray"/><span className="brand-divider"/><span className="brand-unit">AUTO SALES</span></Link><div className="topbar-right"><span className="access-pill"><i/> INTERNAL WORKSPACE</span><span className="user-avatar">{(session.user?.name ?? "RG").slice(0,1).toUpperCase()}</span><form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}><button className="quiet-button" type="submit">Sign out</button></form></div></header>
    <main className="workspace"><div className="workspace-heading"><div><p className="eyebrow">SALES OPERATIONS <span className="slash">/</span> DOCUMENTS</p><h1>Invoice workspace</h1><p className="muted">Build a clear, accurate product invoice for your customer.</p></div><div className="draft-count"><span className="draft-icon">↗</span><div><strong>{drafts.length.toString().padStart(2,"0")}</strong><span>Recent drafts</span></div></div></div>
      <InvoiceBuilder drafts={drafts.map((d) => ({id:d.id, date:String(d.document_date), customer:d.customer?.name ?? "Untitled draft", total:Number(d.totals?.total ?? 0), documentNumber:d.document_number??"", status:d.status}))} subject={subject ?? ""}/>
    </main><footer className="app-footer"><span>RAYMOND GRAY LIMITED</span><span>AUTO SALES OPERATIONS <i>·</i> GHANA</span></footer>
  </div>;
}
