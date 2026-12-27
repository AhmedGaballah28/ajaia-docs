# Architecture

A short note on what was prioritised, what was left out, and why.

## The shape of the app

Next.js App Router, one SQLite file, no external services.

```
Browser
  ├── /                      dashboard: owned + shared documents, upload panel
  ├── /login                 seeded-user sign-in (plain form POST, works without JS)
  └── /docs/[id]             title + TipTap editor + share panel
        │
        ├── fetch() PATCH /api/documents/:id            (autosave)
        ├── fetch() POST  /api/documents/:id/shares     (share / change role)
        └── fetch() DELETE /api/documents/:id/shares?userId=…

Route handlers (server)
  └── src/lib/documents.ts   ← all business rules live here
        ├── src/lib/import.ts        .txt/.md/.docx → editor HTML
        ├── src/lib/validation.ts    titles, roles, upload types, size caps
        └── src/lib/db.ts            schema, seeding, one connection per process
```

Two rules shaped the file layout:

1. **Server components read, route handlers write.** Pages load documents and shares directly
   through the service layer (no client fetch waterfall); the editor and share panel are the only
   client components, and they talk to the API.
2. **Every rule lives in `src/lib/documents.ts`, not in the route handlers.** Permission checks,
   ownership, role changes and import live in one module that takes a `db` and a `userId`, which is
   why the test suite can exercise the real rules without booting a server.

## Data model

```sql
users(id, email UNIQUE, name, password_hash, created_at)
documents(id TEXT PK, title, content_html, owner_id → users, created_at, updated_at)
document_shares(document_id, user_id, role CHECK(role IN ('viewer','editor')),
                created_at, PRIMARY KEY(document_id, user_id))
```

Three decisions worth naming:

- **Content is stored as HTML**, the editor's native format. Saving is a single `UPDATE`; reopening
  is a single `SELECT`. A normalised block model (or a CRDT) would be the right call the moment
  real-time collaboration enters scope — it is not in scope here.
- **Ownership is a column, sharing is a table.** The owner is not a row in `document_shares`, so
  "who can delete this" and "who can share this" are answered by one comparison, and a share row can
  never accidentally grant ownership.
- **Two roles, `viewer` and `editor`.** Enough to make the sharing model visible and testable,
  without inventing a permissions matrix nobody asked for. A viewer sees the same page with a
  read-only editor and an explanatory banner; the API rejects their writes with 403 regardless of
  what the UI shows.

Access is resolved once, in `accessFor()`: owner → editor → viewer → no access. Every mutating
function calls it before touching a row, so a document that is not shared with you is a 403 and a
document that does not exist is a 404 — the two are deliberately distinguishable in the UI.

## Saving

The editor autosaves 900 ms after the last keystroke, on title blur, on `Ctrl/Cmd+S`, and on
`pagehide`/`visibilitychange` so a closing tab does not lose the last sentence. Pending changes are
kept in a ref: if a save fails the payload stays queued, the status line turns red, and the next
edit retries it. Saves are serialised (one in flight at a time) to avoid out-of-order writes.

## Import

`POST /api/upload` takes one multipart file, checks extension and size, then converts:

- `.txt` → paragraphs, with escaped HTML and line breaks preserved inside a paragraph.
- `.md` → a small hand-written converter: headings, bulleted/numbered lists, bold, italic, inline
  code, links. Chosen over a full Markdown parser because the import only needs to land a notes file
  in the editor faithfully, and a 60-line function is easier to reason about than a dependency with
  its own HTML sanitiser requirements.
- `.docx` → `mammoth`, which maps Word styles to semantic HTML (headings, lists, bold/italic).

The result becomes a new document owned by the uploader, titled from the filename.

## Tradeoffs I made on purpose

| Decision | Why | What it costs |
| --- | --- | --- |
| SQLite, single file | Zero setup for a reviewer, real persistence, trivial Docker deploy | One writer at a time; not suitable for many concurrent writers |
| Seeded users, cookie holds a signed user id | Sharing needs two real identities; full auth is not the interesting part of this task | No sign-up, reset or email verification; the cookie is not revocable server-side |
| HTML in one column | Fast to save and reopen, keeps TipTap formatting exactly | No diffing, no per-block history, last write wins |
| Server-rendered pages + small client islands | The dashboard and document page load with content already in them | Sharing changes need a reload to appear in another session |
| `better-sqlite3` (native) | Synchronous API keeps the service layer simple and testable | Native module, so the Docker image needs build tools and `serverExternalPackages` |
| Reseed on boot | Free hosting wipes the disk; a fresh container must still be usable | Demo data returns after every restart (documented in the README) |

## Tests

`npm test` runs 17 Vitest tests: 14 against the real service layer with an in-memory database, plus one
that writes to a temp file, closes the connection, reopens it and asserts that documents, content
and shares are still there. They cover the rules that are expensive to get wrong: ownership vs
sharing, viewer vs editor, role updates replacing rather than duplicating a share, revocation,
validation, and the import conversions.

The UI was verified separately in a real browser (headless Chrome driving the running app): create,
format, import, share, switch users, edit as the shared user, check the read-only view, restart the
server and confirm the content is unchanged. The last three tests call the sign-in and sign-out route
handlers directly with an internal (`0.0.0.0:10000`) request URL and assert the redirect is relative —
that is the proxy bug that would otherwise only show up in production.

## With another day

Real-time editing (Yjs + a websocket, TipTap supports it), a share-link flow for people without an
account, per-document activity, and replacing the HTML column with a document model so edits can be
merged instead of overwritten.
