import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DocumentWorkspace } from "@/components/DocumentWorkspace";
import { TopBar } from "@/components/TopBar";
import { getDb } from "@/lib/db";
import { getDocument, listShares, listUsers } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const db = getDb();

  try {
    const doc = getDocument(db, id, user.id);
    const shares = listShares(db, id, user.id);
    const users = listUsers(db).filter((u) => u.id !== user.id);
    return (
      <>
        <TopBar user={user} />
        <main className="container">
          <DocumentWorkspace document={doc} shares={shares} users={users} currentUserId={user.id} />
        </main>
      </>
    );
  } catch (error) {
    if (error instanceof AppError && error.status === 403) {
      return (
        <>
          <TopBar user={user} />
          <main className="container narrow">
            <div className="card pad">
              <h1 style={{ fontSize: 20, marginTop: 0 }}>No access</h1>
              <p className="hint">
                This document exists but has not been shared with you. Ask the owner to share it, or{" "}
                <Link href="/">go back to your documents</Link>.
              </p>
            </div>
          </main>
        </>
      );
    }
    notFound();
  }
}
