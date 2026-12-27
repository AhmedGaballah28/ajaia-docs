import { ValidationError } from "./errors";

export const MAX_TITLE_LENGTH = 200;
export const MAX_CONTENT_BYTES = 2 * 1024 * 1024; // 2 MB of HTML per document
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB per uploaded file
export const ALLOWED_UPLOAD_EXTENSIONS = [".txt", ".md", ".markdown", ".docx"] as const;
export const SHARE_ROLES = ["viewer", "editor"] as const;
export type ShareRole = (typeof SHARE_ROLES)[number];

export function normalizeTitle(raw: unknown): string {
  if (typeof raw !== "string") throw new ValidationError("Title must be text.");
  const title = raw.replace(/\s+/g, " ").trim();
  if (!title) throw new ValidationError("Title cannot be empty.");
  if (title.length > MAX_TITLE_LENGTH) {
    throw new ValidationError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
  }
  return title;
}

export function validateContent(raw: unknown): string {
  if (typeof raw !== "string") throw new ValidationError("Document content must be text.");
  const bytes = Buffer.byteLength(raw, "utf8");
  if (bytes > MAX_CONTENT_BYTES) {
    throw new ValidationError("This document is too large to save (limit 2 MB).");
  }
  return raw;
}

export function validateRole(raw: unknown): ShareRole {
  if (typeof raw !== "string" || !SHARE_ROLES.includes(raw as ShareRole)) {
    throw new ValidationError("Role must be either “viewer” or “editor”.");
  }
  return raw as ShareRole;
}

export function normalizeEmail(raw: unknown): string {
  if (typeof raw !== "string") throw new ValidationError("Email must be text.");
  const email = raw.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new ValidationError("Enter a valid email address.");
  return email;
}

export function fileExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx === -1 ? "" : filename.slice(idx).toLowerCase();
}

export function validateUploadFile(filename: string, size: number): string {
  const ext = fileExtension(filename);
  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext as (typeof ALLOWED_UPLOAD_EXTENSIONS)[number])) {
    throw new ValidationError(
      `Unsupported file type “${ext || filename}”. Upload a .txt, .md or .docx file.`,
    );
  }
  if (size <= 0) throw new ValidationError("That file is empty.");
  if (size > MAX_UPLOAD_BYTES) throw new ValidationError("That file is larger than 5 MB.");
  return ext;
}

/** Titles come from the filename, without its extension. */
export function titleFromFilename(filename: string): string {
  const base = filename.split(/[\\/]/).pop() || "Untitled";
  const ext = fileExtension(base);
  const withoutExt = ext ? base.slice(0, -ext.length) : base;
  const cleaned = withoutExt.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return normalizeTitle(cleaned || "Imported document");
}
