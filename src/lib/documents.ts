import crypto from "node:crypto";
import type { DB } from "./db";
import { ForbiddenError, NotFoundError, UnauthorizedError, ValidationError } from "./errors";
import { verifyPassword } from "./password";
import { fileToHtml } from "./import";
import {
  normalizeEmail,
  normalizeTitle,
  titleFromFilename,
  validateContent,
  validateRole,
  validateUploadFile,
  type ShareRole,
} from "./validation";

export type Access = "owner" | "editor" | "viewer";

export type DocumentRow = {
  id: string;
  title: string;
  content_html: string;
  owner_id: number;
  created_at: string;
  updated_at: string;
};

export type DocumentSummary = {
  id: string;
  title: string;
  ownerId: number;
  ownerName: string;
  access: Access;
  updatedAt: string;
  excerpt: string;
};

export type DocumentDetail = DocumentSummary & { contentHtml: string };

export type PublicUser = { id: number; email: string; name: string };

export type ShareRow = { userId: number; email: string; name: string; role: ShareRole };

export function excerptOf(html: string, limit = 140): string {
  const text = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text;
}

export function listUsers(db: DB): PublicUser[] {
  return db.prepare("SELECT id, email, name FROM users ORDER BY name").all() as PublicUser[];
}

export function getUserById(db: DB, id: number): PublicUser | null {
  return (db.prepare("SELECT id, email, name FROM users WHERE id = ?").get(id) as PublicUser) ?? null;
}

export function authenticate(db: DB, email: unknown, password: unknown): PublicUser {
  if (typeof email !== "string" || typeof password !== "string") {
    throw new UnauthorizedError("Enter your email and password.");
  }
  const row = db
    .prepare("SELECT id, email, name, password_hash FROM users WHERE email = ?")
    .get(email.trim().toLowerCase()) as (PublicUser & { password_hash: string }) | undefined;
  // Same message either way so the form does not reveal which emails exist.
  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new UnauthorizedError("That email and password do not match a demo account.");
  }
  return { id: row.id, email: row.email, name: row.name };
}

function accessFor(db: DB, doc: DocumentRow, userId: number): Access | null {
  if (doc.owner_id === userId) return "owner";
  const share = db
    .prepare("SELECT role FROM document_shares WHERE document_id = ? AND user_id = ?")
    .get(doc.id, userId) as { role: ShareRole } | undefined;
  return share ? share.role : null;
}

function requireRow(db: DB, documentId: string): DocumentRow {
  const doc = db.prepare("SELECT * FROM documents WHERE id = ?").get(documentId) as
    | DocumentRow
    | undefined;
  if (!doc) throw new NotFoundError("That document does not exist.");
  return doc;
}

export function listDocuments(
  db: DB,
  userId: number,
): { owned: DocumentSummary[]; shared: DocumentSummary[] } {
  const ownedRows = db
    .prepare(
      `SELECT d.*, u.name AS owner_name FROM documents d
       JOIN users u ON u.id = d.owner_id
       WHERE d.owner_id = ? ORDER BY d.updated_at DESC`,
    )
    .all(userId) as (DocumentRow & { owner_name: string })[];

  const sharedRows = db
    .prepare(
      `SELECT d.*, u.name AS owner_name, s.role FROM documents d
       JOIN users u ON u.id = d.owner_id
       JOIN document_shares s ON s.document_id = d.id
       WHERE s.user_id = ? ORDER BY d.updated_at DESC`,
    )
    .all(userId) as (DocumentRow & { owner_name: string; role: ShareRole })[];

  const toSummary = (row: DocumentRow & { owner_name: string }, access: Access): DocumentSummary => ({
    id: row.id,
    title: row.title,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    access,
    updatedAt: row.updated_at,
    excerpt: excerptOf(row.content_html),
  });

  return {
    owned: ownedRows.map((r) => toSummary(r, "owner")),
    shared: sharedRows.map((r) => toSummary(r, r.role)),
  };
}

export function createDocument(
  db: DB,
  userId: number,
  input: { title?: unknown; contentHtml?: unknown } = {},
): DocumentDetail {
  const title = normalizeTitle(input.title ?? "Untitled document");
  const contentHtml = validateContent(input.contentHtml ?? "<p></p>");
  const id = crypto.randomUUID();
  db.prepare("INSERT INTO documents (id, title, content_html, owner_id) VALUES (?, ?, ?, ?)").run(
    id,
    title,
    contentHtml,
    userId,
  );
  const created = getDocument(db, id, userId);
  if (!created) throw new NotFoundError("That document does not exist.");
  return created;
}

/** Returns the document when the user owns it or it is shared with them; otherwise throws. */
export function getDocument(db: DB, documentId: string, userId: number): DocumentDetail {
  const doc = requireRow(db, documentId);
  const access = accessFor(db, doc, userId);
  if (!access) throw new ForbiddenError("This document has not been shared with you.");
  const owner = getUserById(db, doc.owner_id);
  return {
    id: doc.id,
    title: doc.title,
    ownerId: doc.owner_id,
    ownerName: owner?.name ?? "Unknown",
    access,
    updatedAt: doc.updated_at,
    excerpt: excerptOf(doc.content_html),
    contentHtml: doc.content_html,
  };
}

export function updateDocument(
  db: DB,
  documentId: string,
  userId: number,
  input: { title?: unknown; contentHtml?: unknown },
): DocumentDetail {
  const doc = requireRow(db, documentId);
  const access = accessFor(db, doc, userId);
  if (!access) throw new ForbiddenError("This document has not been shared with you.");
  if (access === "viewer") throw new ForbiddenError("You have read-only access to this document.");

  const fields: string[] = [];
  const values: unknown[] = [];
  if (input.title !== undefined) {
    fields.push("title = ?");
    values.push(normalizeTitle(input.title));
  }
  if (input.contentHtml !== undefined) {
    fields.push("content_html = ?");
    values.push(validateContent(input.contentHtml));
  }
  if (!fields.length) throw new ValidationError("Nothing to update: send a title or contentHtml.");
  fields.push("updated_at = datetime('now')");
  values.push(documentId);

  db.prepare(`UPDATE documents SET ${fields.join(", ")} WHERE id = ?`).run(...values);
  return getDocument(db, documentId, userId);
}

export function deleteDocument(db: DB, documentId: string, userId: number): void {
  const doc = requireRow(db, documentId);
  if (doc.owner_id !== userId) throw new ForbiddenError("Only the owner can delete this document.");
  db.prepare("DELETE FROM documents WHERE id = ?").run(documentId);
}

export function listShares(db: DB, documentId: string, userId: number): ShareRow[] {
  const doc = requireRow(db, documentId);
  if (accessFor(db, doc, userId) === null) {
    throw new ForbiddenError("This document has not been shared with you.");
  }
  return db
    .prepare(
      `SELECT s.user_id AS userId, u.email, u.name, s.role FROM document_shares s
       JOIN users u ON u.id = s.user_id WHERE s.document_id = ? ORDER BY u.name`,
    )
    .all(documentId) as ShareRow[];
}

export function shareDocument(
  db: DB,
  documentId: string,
  ownerId: number,
  input: { email?: unknown; role?: unknown },
): ShareRow {
  const doc = requireRow(db, documentId);
  if (doc.owner_id !== ownerId) throw new ForbiddenError("Only the owner can share this document.");

  const email = normalizeEmail(input.email);
  const role = validateRole(input.role);
  const target = db.prepare("SELECT id, email, name FROM users WHERE email = ?").get(email) as
    | PublicUser
    | undefined;
  if (!target) throw new NotFoundError(`No account found for ${email}. Use one of the demo accounts.`);
  if (target.id === ownerId) throw new ValidationError("You already own this document.");

  db.prepare(
    `INSERT INTO document_shares (document_id, user_id, role) VALUES (?, ?, ?)
     ON CONFLICT(document_id, user_id) DO UPDATE SET role = excluded.role`,
  ).run(documentId, target.id, role);

  return { userId: target.id, email: target.email, name: target.name, role };
}

export function unshareDocument(db: DB, documentId: string, ownerId: number, targetUserId: number): void {
  const doc = requireRow(db, documentId);
  if (doc.owner_id !== ownerId) throw new ForbiddenError("Only the owner can change access.");
  db.prepare("DELETE FROM document_shares WHERE document_id = ? AND user_id = ?").run(
    documentId,
    targetUserId,
  );
}

/** Turn an uploaded .txt / .md / .docx into a new document owned by the uploader. */
export async function importDocument(
  db: DB,
  userId: number,
  filename: string,
  buffer: Buffer,
): Promise<DocumentDetail> {
  validateUploadFile(filename, buffer.length);
  const { html } = await fileToHtml(filename, buffer);
  return createDocument(db, userId, { title: titleFromFilename(filename), contentHtml: html });
}
