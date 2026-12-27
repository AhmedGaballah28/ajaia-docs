"use client";

import { useState } from "react";
import type { Access, PublicUser, ShareRow } from "@/lib/documents";

export function SharePanel({
  documentId,
  isOwner,
  access,
  ownerName,
  initialShares,
  users,
  currentUserId,
}: {
  documentId: string;
  isOwner: boolean;
  access: Access;
  ownerName: string;
  initialShares: ShareRow[];
  users: PublicUser[];
  currentUserId: number;
}) {
  const [shares, setShares] = useState<ShareRow[]>(initialShares);
  const [email, setEmail] = useState(users[0]?.email ?? "");
  const [role, setRole] = useState<"viewer" | "editor">("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const alreadyShared = new Set(shares.map((s) => s.email));

  async function addShare(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not share.");
      const share = data.share as ShareRow;
      setShares((prev) => [...prev.filter((s) => s.userId !== share.userId), share]);
      setNotice(`${share.name} can now ${share.role === "editor" ? "edit" : "view"} this document.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not share.");
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(userId: number, nextRole: "viewer" | "editor") {
    const target = shares.find((s) => s.userId === userId);
    if (!target) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: target.email, role: nextRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not change access.");
      setShares((prev) => prev.map((s) => (s.userId === userId ? data.share : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change access.");
    } finally {
      setBusy(false);
    }
  }

  async function removeShare(userId: number) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares?userId=${userId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not remove access.");
      }
      setShares((prev) => prev.filter((s) => s.userId !== userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove access.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="card panel">
      <h2>Share</h2>
      <div className="owner-line">
        Owner: <strong>{ownerName}</strong>
        {!isOwner ? ` · you have ${access} access` : ""}
      </div>

      {shares.length === 0 ? (
        <p className="hint" style={{ margin: "10px 0" }}>
          {isOwner ? "Not shared with anyone yet." : "Only the owner has access."}
        </p>
      ) : (
        shares.map((share) => (
          <div className="share-row" key={share.userId}>
            <div className="who">
              <span className="name">{share.name}</span>
              <span className="email">{share.email}</span>
            </div>
            {isOwner ? (
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <select
                  value={share.role}
                  disabled={busy}
                  aria-label={`Access for ${share.name}`}
                  onChange={(e) => changeRole(share.userId, e.target.value as "viewer" | "editor")}
                  style={{ width: 88, padding: "3px 6px", fontSize: 12 }}
                >
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                </select>
                <button
                  className="btn ghost small"
                  onClick={() => removeShare(share.userId)}
                  disabled={busy}
                  aria-label={`Remove access for ${share.name}`}
                >
                  ✕
                </button>
              </div>
            ) : (
              <span className={`badge ${share.role}`}>{share.role}</span>
            )}
          </div>
        ))
      )}

      {isOwner ? (
        <form onSubmit={addShare}>
          <select
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Person to share with"
            disabled={busy || users.length === 0}
          >
            {users.map((u) => (
              <option key={u.id} value={u.email}>
                {u.name} ({u.email}){alreadyShared.has(u.email) ? " · shared" : ""}
              </option>
            ))}
          </select>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as "viewer" | "editor")}
            aria-label="Access level"
            disabled={busy}
          >
            <option value="editor">Can edit</option>
            <option value="viewer">Can view</option>
          </select>
          <button className="btn primary small" type="submit" disabled={busy || !email}>
            {busy ? "Working…" : alreadyShared.has(email) ? "Update access" : "Share"}
          </button>
        </form>
      ) : (
        <p className="hint" style={{ marginTop: 12 }}>
          Only the owner can change who has access.
        </p>
      )}

      {notice ? <div className="alert ok" style={{ marginTop: 12 }}>{notice}</div> : null}
      {error ? <div className="alert error" style={{ marginTop: 12 }}>{error}</div> : null}
      <p className="hint" style={{ marginTop: 14, fontSize: 12 }}>
        Signed in as user #{currentUserId}. Sign in as another demo user to see this document under
        &ldquo;Shared with you&rdquo;.
      </p>
    </aside>
  );
}
