import Link from "next/link";
import type { DocumentSummary } from "@/lib/documents";

function timeAgo(iso: string): string {
  // SQLite stores UTC without a zone marker ("2026-12-27 17:04:11").
  const stamp = iso.includes("T") ? iso : iso.replace(" ", "T") + "Z";
  const diff = Date.now() - new Date(stamp).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(stamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function DocumentList({
  documents,
  showOwner,
}: {
  documents: DocumentSummary[];
  showOwner: boolean;
}) {
  if (!documents.length) {
    return <div className="empty">Nothing here yet.</div>;
  }
  return (
    <div className="doc-list">
      {documents.map((doc) => (
        <div className="doc-row" key={doc.id}>
          <div className="main">
            <Link className="title" href={`/docs/${doc.id}`}>
              {doc.title}
            </Link>
            <div className="meta">
              {showOwner ? `${doc.ownerName} · ` : ""}
              {doc.excerpt || "Empty document"}
            </div>
          </div>
          <div className="side">
            <span className="hint">{timeAgo(doc.updatedAt)}</span>
            <span className={`badge ${doc.access}`}>{doc.access}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
