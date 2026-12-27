"use client";

import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DocumentDetail, PublicUser, ShareRow } from "@/lib/documents";
import { SharePanel } from "./SharePanel";

type SaveState = "saved" | "saving" | "unsaved" | "error";

const AUTOSAVE_MS = 900;

function ToolbarButton({
  onClick,
  active,
  disabled,
  title,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`tb${active ? " active" : ""}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={active ? "true" : "false"}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor, disabled }: { editor: Editor | null; disabled: boolean }) {
  if (!editor) return <div className="toolbar" />;
  const chain = () => editor.chain().focus();
  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <ToolbarButton
        title="Bold (Ctrl+B)"
        active={editor.isActive("bold")}
        disabled={disabled}
        onClick={() => chain().toggleBold().run()}
      >
        <b>B</b>
      </ToolbarButton>
      <ToolbarButton
        title="Italic (Ctrl+I)"
        active={editor.isActive("italic")}
        disabled={disabled}
        onClick={() => chain().toggleItalic().run()}
      >
        <i>I</i>
      </ToolbarButton>
      <ToolbarButton
        title="Underline (Ctrl+U)"
        active={editor.isActive("underline")}
        disabled={disabled}
        onClick={() => chain().toggleUnderline().run()}
      >
        <u>U</u>
      </ToolbarButton>
      <span className="sep" />
      <ToolbarButton
        title="Heading 1"
        active={editor.isActive("heading", { level: 1 })}
        disabled={disabled}
        onClick={() => chain().toggleHeading({ level: 1 }).run()}
      >
        H1
      </ToolbarButton>
      <ToolbarButton
        title="Heading 2"
        active={editor.isActive("heading", { level: 2 })}
        disabled={disabled}
        onClick={() => chain().toggleHeading({ level: 2 }).run()}
      >
        H2
      </ToolbarButton>
      <ToolbarButton
        title="Heading 3"
        active={editor.isActive("heading", { level: 3 })}
        disabled={disabled}
        onClick={() => chain().toggleHeading({ level: 3 }).run()}
      >
        H3
      </ToolbarButton>
      <span className="sep" />
      <ToolbarButton
        title="Bulleted list"
        active={editor.isActive("bulletList")}
        disabled={disabled}
        onClick={() => chain().toggleBulletList().run()}
      >
        • List
      </ToolbarButton>
      <ToolbarButton
        title="Numbered list"
        active={editor.isActive("orderedList")}
        disabled={disabled}
        onClick={() => chain().toggleOrderedList().run()}
      >
        1. List
      </ToolbarButton>
      <ToolbarButton
        title="Quote"
        active={editor.isActive("blockquote")}
        disabled={disabled}
        onClick={() => chain().toggleBlockquote().run()}
      >
        ❝
      </ToolbarButton>
      <span className="sep" />
      <ToolbarButton
        title="Undo (Ctrl+Z)"
        disabled={disabled || !editor.can().undo()}
        onClick={() => chain().undo().run()}
      >
        ↶
      </ToolbarButton>
      <ToolbarButton
        title="Redo (Ctrl+Shift+Z)"
        disabled={disabled || !editor.can().redo()}
        onClick={() => chain().redo().run()}
      >
        ↷
      </ToolbarButton>
    </div>
  );
}

export function DocumentWorkspace({
  document: doc,
  shares,
  users,
  currentUserId,
}: {
  document: DocumentDetail;
  shares: ShareRow[];
  users: PublicUser[];
  currentUserId: number;
}) {
  const router = useRouter();
  const canEdit = doc.access === "owner" || doc.access === "editor";
  const isOwner = doc.access === "owner";

  const [title, setTitle] = useState(doc.title);
  const lastSavedTitle = useRef(doc.title);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const pending = useRef<{ title?: string; contentHtml?: string }>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);

  const flush = useCallback(async () => {
    if (inFlight.current) return;
    const body = pending.current;
    if (body.title === undefined && body.contentHtml === undefined) return;
    pending.current = {};
    inFlight.current = true;
    setSaveState("saving");
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not save.");
      }
      if (typeof body.title === "string" && body.title.trim()) lastSavedTitle.current = body.title.trim();
      setError(null);
      setSavedAt(new Date());
      const hasMore =
        pending.current.title !== undefined || pending.current.contentHtml !== undefined;
      setSaveState(hasMore ? "unsaved" : "saved");
    } catch (err) {
      // Keep the unsaved work in `pending` so the next edit retries it.
      pending.current = { ...body, ...pending.current };
      setSaveState("error");
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      inFlight.current = false;
    }
  }, [doc.id]);

  const scheduleSave = useCallback(() => {
    setSaveState("unsaved");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), AUTOSAVE_MS);
  }, [flush]);

  const editor = useEditor({
    // StarterKit v3 already bundles Underline, so it is not added twice.
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Placeholder.configure({
        placeholder: canEdit ? "Start writing…" : "This document is read-only for you.",
      }),
    ],
    content: doc.contentHtml,
    editable: canEdit,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": "Document body",
      },
    },
    onUpdate: ({ editor: instance }) => {
      pending.current.contentHtml = instance.getHTML();
      scheduleSave();
    },
  });

  // Save anything left in the buffer when the tab is hidden or closed.
  useEffect(() => {
    const onHide = () => {
      if (pending.current.contentHtml === undefined && pending.current.title === undefined) return;
      void flush();
    };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [flush]);

  // Ctrl/Cmd+S saves immediately.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (timer.current) clearTimeout(timer.current);
        if (editor) pending.current.contentHtml = editor.getHTML();
        void flush();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor, flush]);

  function onTitleChange(value: string) {
    setTitle(value);
    if (!canEdit) return;
    // An empty title is not worth an error message: hold the value locally and
    // put the last saved title back when the field loses focus.
    if (!value.trim()) return;
    pending.current.title = value;
    scheduleSave();
  }

  async function remove() {
    if (!confirm("Delete this document for everyone? This cannot be undone.")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not delete.");
      }
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
      setDeleting(false);
    }
  }

  const statusLabel =
    saveState === "saving"
      ? "Saving…"
      : saveState === "unsaved"
        ? "Unsaved changes"
        : saveState === "error"
          ? "Save failed"
          : savedAt
            ? `Saved ${savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
            : "All changes saved";

  return (
    <>
      <div className="doc-head">
        <div className="left">
          <Link className="btn ghost small" href="/">
            ← Documents
          </Link>
          <input
            className="title-input"
            value={title}
            readOnly={!canEdit}
            aria-label="Document title"
            onChange={(e) => onTitleChange(e.target.value)}
            onBlur={() => {
              if (!title.trim()) {
                setTitle(lastSavedTitle.current);
                delete pending.current.title;
                return;
              }
              if (pending.current.title !== undefined) {
                if (timer.current) clearTimeout(timer.current);
                void flush();
              }
            }}
            maxLength={200}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className={`status ${saveState}`}>
            <span className="pip" />
            {statusLabel}
          </span>
          {isOwner ? (
            <button className="btn danger small" onClick={remove} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </button>
          ) : null}
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}
      {!canEdit ? (
        <div className="alert ok" style={{ background: "#fff8e6", borderColor: "#f2dfae", color: "#8a6100" }}>
          You have <strong>read-only</strong> access to this document. The owner can change that in Share.
        </div>
      ) : null}

      <div className="editor-shell">
        <div className="editor-card">
          <Toolbar editor={editor} disabled={!canEdit} />
          <EditorContent editor={editor} />
        </div>
        <SharePanel
          documentId={doc.id}
          isOwner={isOwner}
          access={doc.access}
          ownerName={doc.ownerName}
          initialShares={shares}
          users={users}
          currentUserId={currentUserId}
        />
      </div>
    </>
  );
}
