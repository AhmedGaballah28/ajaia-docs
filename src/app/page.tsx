import { redirect } from "next/navigation";
import { DocumentList } from "@/components/DocumentList";
import { NewDocumentButton } from "@/components/NewDocumentButton";
import { TopBar } from "@/components/TopBar";
import { UploadPanel } from "@/components/UploadPanel";
import { getDb } from "@/lib/db";
import { listDocuments } from "@/lib/documents";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { owned, shared } = listDocuments(getDb(), user.id);

  return (
    <>
      <TopBar user={user} />
      <main className="container">
        <div className="page-head">
          <div>
            <h1>Your documents</h1>
            <p>Create, import and share documents. Everything saves to SQLite.</p>
          </div>
          <NewDocumentButton />
        </div>

        <UploadPanel />

        <section className="section">
          <h2>
            Owned by you <span className="count">{owned.length}</span>
          </h2>
          <DocumentList documents={owned} showOwner={false} />
        </section>

        <section className="section">
          <h2>
            Shared with you <span className="count">{shared.length}</span>
          </h2>
          <DocumentList documents={shared} showOwner />
        </section>

        <p className="footer-note">
          Ajaia take-home build · Next.js + TipTap + SQLite · demo accounts are listed on the sign-in page
        </p>
      </main>
    </>
  );
}
