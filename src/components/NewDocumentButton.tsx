"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function NewDocumentButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled document" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not create the document.");
      router.push(`/docs/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the document.");
      setBusy(false);
    }
  }

  return (
    <>
      <button className="btn primary" onClick={create} disabled={busy}>
        {busy ? "Creating…" : "New document"}
      </button>
      {error ? <div className="alert error" style={{ marginTop: 8 }}>{error}</div> : null}
    </>
  );
}
