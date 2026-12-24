import { auth, signOut } from "@/auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { listDrafts, listIssued, listReceipts } from "./actions";
import InvoiceBuilder from "./invoice-builder";
import Image from "next/image";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await auth();
  if (!session) redirect("/login");
  const localPreview = process.env.NODE_ENV === "development" && !process.env.DATABASE_URL;
  const [draftsResult, issuedResult, receiptsResult] = localPreview
    ? [{ items: [] }, { items: [] }, { items: [] }]
    : await Promise.all([listDrafts(), listIssued(), listReceipts()]);
  const drafts = draftsResult.items;
  const issued = issuedResult.items;
  const receipts = receiptsResult.items;
  const subject = (session as typeof session & { subject?: string }).subject;
  return <div className="app-shell">
    <header className="topbar"><Link className="brand" href="/"><Image src="/raymond-gray-wordmark.png" alt="Raymond Gray" width={200} height={60} unoptimized /><span className="brand-divider"/><span className="brand-unit">AUTO SALES</span></Link><div className="topbar-right"><span className="access-pill"><i/> INTERNAL WORKSPACE</span><span className="user-avatar">{(session.user?.name ?? "RG").slice(0,1).toUpperCase()}</span><form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}><button className="quiet-button" type="submit">Sign out</button></form></div></header>
    <main id="main-content" className="workspace">
      <div className="workspace-heading">
        <div>
          <p className="eyebrow">SALES OPERATIONS <span className="slash">/</span> DOCUMENTS</p>
          <h1>Invoice workspace</h1>
          <p className="muted">Build a clear, accurate product invoice for your customer.</p>
        </div>
        <div className="draft-count">
          <span className="draft-icon">↗</span>
          <div><strong>{drafts.length.toString().padStart(2, "0")}</strong><span>Drafts</span></div>
          <div><strong>{issued.length.toString().padStart(2, "0")}</strong><span>Issued</span></div>
          <div><strong>{receipts.length.toString().padStart(2, "0")}</strong><span>Receipts</span></div>
        </div>
      </div>
      <InvoiceBuilder
        drafts={drafts}
        issued={issued}
        receipts={receipts}
        subject={subject ?? ""}
      />
    </main>
    <footer className="app-footer"><span>RAYMOND GRAY LIMITED</span><span>AUTO SALES OPERATIONS <i>·</i> GHANA</span></footer>
  </div>;
}
