# Ajaia Docs

A small collaborative document editor: create and format rich-text documents, import a file as a
new document, and share documents with other users. Built for the Ajaia take-home.

**Stack:** Next.js 16 (App Router) · TypeScript · TipTap (ProseMirror) · SQLite via `better-sqlite3`
· no paid services, no API keys, no external accounts.

---

## Run it locally

Requires Node.js 20+ (tested on Node 22).

```bash
npm install
npm run dev            # http://localhost:3000
```

Production build:

```bash
npm run build
npm start              # http://localhost:3000
```

Tests:

```bash
npm test
```

The database file is created and seeded automatically on first boot (the demo users are upserted, so
the documented password always works), so there is no migration step.
It lives in `./data/app.db` by default; set `DATA_DIR` (or `DATABASE_PATH`) to put it elsewhere.

### Seeded demo accounts

Every account uses the same password, and the sign-in page lists them:

| Name          | Email               | Password     |
| ------------- | ------------------- | ------------ |
| Ahmed Hisham  | `ahmed@ajaia.demo`  | `ajaia1234`  |
| Sara Mansour  | `sara@ajaia.demo`   | `ajaia1234`  |
| Omar Fathy    | `omar@ajaia.demo`   | `ajaia1234`  |

Two documents are seeded too:

- **Welcome to Ajaia Docs** — owned by Ahmed, shared with Sara as an *editor*.
- **Sprint 12 — meeting notes** — owned by Sara, shared with Ahmed as a *viewer* (so you can see
  the read-only state without changing anything).

To watch sharing work end to end, sign in as Ahmed in one browser and Sara in another (or a private
window) and look at "Shared with you" on each dashboard.

## What it does

1. **Create and edit documents.** A document has a title and a rich-text body. Formatting: bold,
   italic, underline, H1–H3 headings, bulleted lists, numbered lists, blockquote, undo/redo.
   Edits save automatically (900 ms after you stop typing), the toolbar shows save state, and
   `Ctrl/Cmd+S` saves immediately. Everything is stored as HTML in SQLite, so formatting survives a
   refresh and a server restart.
2. **Import a file.** Drag a file onto the upload panel or browse for one. The file becomes a new
   document you own, titled from the filename.
   **Supported upload types: `.txt`, `.md` / `.markdown`, `.docx`** (up to 5 MB). Anything else is
   rejected with a message that names the supported types.
3. **Share.** Each document has one owner. The owner can grant another seeded user **editor** (can
   edit) or **viewer** (read-only) access, change that role, or revoke it. The dashboard separates
   **Owned by you** from **Shared with you** and badges each shared document with its access level.
4. **Persistence.** Users, documents, HTML content and shares all live in SQLite. Restarting the
   process loses nothing.
5. **Validation and errors.** Titles are trimmed and length-checked, content is size-capped, uploads
   are type- and size-checked, unknown users and bad roles are rejected, and the API returns proper
   status codes (401/403/404/422) that the UI surfaces inline.

## Deploying with Docker

```bash
docker build -t ajaia-docs .
docker run -p 3000:3000 -e SESSION_SECRET="$(openssl rand -hex 32)" ajaia-docs
```

The image runs the Next.js standalone server on port 3000 and stores SQLite at `/data`.

**Important for the free hosting plan.** This is designed to run on Render's free web service
(Docker, no credit card). Free instances have an **ephemeral disk**: the container filesystem is
wiped whenever the service restarts or redeploys. That is handled deliberately — on boot the app
creates the schema and reseeds the demo users and sample documents if they are missing, so a fresh
container comes up in a working state instead of an empty one. The consequence is that anything a
reviewer creates is lost on the next restart. Attaching a persistent disk at `/data` (a paid Render
feature) makes data durable with no code change.

On Render's free plan the service also sleeps after a period of inactivity, so the first request
after a quiet spell takes up to a minute to wake the container; after that it is fast again.

Set these environment variables on the host:

| Variable         | Purpose                                              | Default                        |
| ---------------- | ---------------------------------------------------- | ------------------------------ |
| `PORT`           | Port to listen on                                    | `3000`                         |
| `DATA_DIR`       | Directory for `app.db`                               | `./data` (`/data` in the image) |
| `SESSION_SECRET` | HMAC key for session cookies — set this in production | insecure dev fallback          |

## Limits and deliberate omissions

- No real-time collaboration, comments, version history or presence. Sharing is per document, per
  user, and refreshes on reload.
- Authentication is a lightweight seeded-user login (cookie holds a signed user id) — no sign-up, no
  password reset, no email verification.
- Documents are stored as HTML, which is simple and fast but not a CRDT; concurrent edits to the
  same document last-write-wins.
- Markdown import covers a deliberately small subset (headings, lists, bold, italic, inline code,
  links). `.docx` import uses `mammoth` and keeps structure, not exact styling.

See `ARCHITECTURE.md` for the design reasoning and `SUBMISSION.md` for what is and is not finished.
