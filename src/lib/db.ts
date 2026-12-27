import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { hashPassword } from "./password";
import { WELCOME_HTML, MEETING_HTML } from "./seed-content";

export type DB = Database.Database;

/**
 * Where the SQLite file lives. On Render (and most PaaS free tiers) the disk is
 * ephemeral, so the database is rebuilt and reseeded on every boot. Set DATA_DIR
 * to a mounted volume to keep data across restarts.
 */
export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
export const DB_PATH = process.env.DATABASE_PATH || path.join(DATA_DIR, "app.db");

/** Seeded demo accounts. Documented in README so reviewers can sign in. */
export const DEMO_PASSWORD = "ajaia1234";
export const SEED_USERS = [
  { email: "ahmed@ajaia.demo", name: "Ahmed Hisham" },
  { email: "sara@ajaia.demo", name: "Sara Mansour" },
  { email: "omar@ajaia.demo", name: "Omar Fathy" },
];

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS documents (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  content_html TEXT NOT NULL DEFAULT '',
  owner_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS document_shares (
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('viewer', 'editor')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (document_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id);
CREATE INDEX IF NOT EXISTS idx_shares_user ON document_shares(user_id);
`;

export function migrate(db: DB): void {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
}

/**
 * Insert the demo users and sample documents if they are missing.
 * Idempotent: safe to run on every boot.
 */
export function seed(db: DB): void {
  // Upsert, not INSERT OR IGNORE: the demo accounts must always accept the
  // documented password, even if an older database file already holds a row
  // with a different hash (a container restart can reuse the filesystem).
  const insertUser = db.prepare(
    `INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash`,
  );
  const findUser = db.prepare("SELECT id FROM users WHERE email = ?");
  const countDocs = db.prepare("SELECT COUNT(*) AS n FROM documents");

  const tx = db.transaction(() => {
    const hash = hashPassword(DEMO_PASSWORD);
    for (const u of SEED_USERS) insertUser.run(u.email, u.name, hash);
    if ((countDocs.get() as { n: number }).n > 0) return;

    const ahmed = findUser.get("ahmed@ajaia.demo") as { id: number };
    const sara = findUser.get("sara@ajaia.demo") as { id: number };
    const insertDoc = db.prepare(
      "INSERT INTO documents (id, title, content_html, owner_id) VALUES (?, ?, ?, ?)",
    );
    const insertShare = db.prepare(
      "INSERT OR IGNORE INTO document_shares (document_id, user_id, role) VALUES (?, ?, ?)",
    );

    insertDoc.run("doc-welcome", "Welcome to Ajaia Docs", WELCOME_HTML, ahmed.id);
    insertDoc.run("doc-sprint-notes", "Sprint 12 — meeting notes", MEETING_HTML, sara.id);

    // One shared-with-you document (editor) and one read-only document (viewer).
    insertShare.run("doc-welcome", sara.id, "editor");
    insertShare.run("doc-sprint-notes", ahmed.id, "viewer");
  });
  tx();
}

export function openDatabase(file: string = DB_PATH): DB {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  migrate(db);
  seed(db);
  return db;
}

// Next.js dev mode reloads modules; keep one connection per process.
const globalForDb = globalThis as unknown as { __ajaiaDb?: DB };

export function getDb(): DB {
  if (!globalForDb.__ajaiaDb) globalForDb.__ajaiaDb = openDatabase();
  return globalForDb.__ajaiaDb;
}
