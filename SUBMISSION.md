# Submission

Ajaia take-home: a small collaborative document editor.

## What is in this folder

```
ajaia-assignment/
├── README.md              setup, run instructions, seeded accounts, deploy notes
├── ARCHITECTURE.md        scope decisions and tradeoffs
├── AI_WORKFLOW.md         how AI was used, what was changed, how it was verified
├── SUBMISSION.md          this file
├── VIDEO_SCRIPT.md        the 3–5 minute walkthrough, in order
├── Dockerfile             production image (Render free web service friendly)
├── src/
│   ├── app/               pages (/login, /, /docs/[id]) and API routes
│   ├── components/        editor workspace, toolbar, share panel, upload, lists
│   └── lib/               db + seeding, service layer, import, validation, session
├── tests/                17 Vitest tests: service rules, persistence, and the auth routes
└── screenshots/           evidence of the end-to-end run described below
```

Run it with `npm install && npm run dev` (or `npm run build && npm start`), then sign in as
`ahmed@ajaia.demo` / `ajaia1234`. All three demo accounts and the seeded documents are listed in the
README and on the sign-in page.

## What works (verified, not assumed)

Checked in a real browser against the production build; screenshots in `screenshots/`.

1. **Create, rename, edit, reopen.** New document → renamed → formatted with a heading, bold,
   italic, underline, a bulleted list and a numbered list → saved → reopened with the formatting
   intact (`01`–`04`, `12`).
2. **Autosave and explicit save.** Status line moves from "Unsaved changes" to "Saved 07:25 PM";
   `Ctrl/Cmd+S` saves immediately; the last change survives closing the tab.
3. **File import.** `.md` upload becomes a new document titled from the filename with headings,
   bold, italic and both list types preserved (`06`). `.txt` and `.docx` go through the same pipeline.
4. **Upload validation.** A `.png` is rejected with "Unsupported file type … Upload a .txt, .md or
   .docx file." (`05`).
5. **Sharing.** Owner grants Sara *editor* access (`07`, `08`); the document appears under "Shared
   with you" for Sara with an `editor` badge (`09`); Sara opens it and sees the owner's content and
   formatting (`10`), edits it, and the edit is saved.
6. **Owned vs shared.** The dashboard has separate "Owned by you" and "Shared with you" sections
   with counts and access badges (`02`, `09`).
7. **Read-only access.** A viewer (Ahmed on Sara's document) gets a non-editable editor and a banner
   explaining it (`11`); the API also rejects their writes with 403.
8. **Persistence.** The server was stopped and restarted against the same SQLite file: title,
   formatting, both users' edits, the share and the imported document were all still there (`12`,
   `13`).
9. **Tests.** `npm test` → 17 passing, including one that reopens the database file and asserts
   documents, content and shares survived, and three that pin the sign-in/sign-out redirects to
   relative paths (see below).

## What is incomplete or known to be rough

- **No real-time collaboration.** Two people editing the same document do not see each other's
  changes until reload; the last save wins. This is the biggest gap against "Google-Docs-like".
- **Ephemeral data on the free hosting tier.** The app reseeds on boot, so on Render's free plan
  anything a reviewer creates disappears on restart. Documented in the README; a paid disk at
  `/data` fixes it without code changes. The free instance also sleeps when idle, so the first
  request after a quiet spell takes up to a minute.
- **Authentication is demo-grade.** The sign-in and sign-out redirects are relative on purpose: behind
a proxy the request URL is the container's internal address (`http://0.0.0.0:10000` on Render), and an
absolute redirect built from it lands the browser on an unreachable host. A test covers it.
 Three seeded users, signed cookie, no sign-up, no password reset,
  no server-side session revocation. `SESSION_SECRET` must be set on a public host (a dev fallback
  is used otherwise).
- **Markdown import covers a subset.** Headings, lists, bold, italic, inline code and links. Fenced
  code blocks, tables and images come through as plain text.
- **`.docx` import keeps structure, not styling.** Fonts, colours and exact spacing are dropped.
- **Small UX gaps.** Delete uses the browser `confirm()`; there is no document search, no sorting
  controls, no "recently edited by" attribution; sharing changes appear in another session only
  after a reload.

## With another 2–4 hours I would build

1. **Real-time editing** with Yjs + a small websocket server and TipTap's collaboration extension,
   with a "someone else is editing" presence indicator. This is the feature the brief's "Google
   Docs-like" framing actually implies.
2. **Share by link** with a role-limited token, so a reviewer can hand a document to someone without
   an account — and an activity log per document ("Sara edited this 3 minutes ago").
3. **A CI job** that runs `npm test` plus the browser walkthrough script against the Docker image, so
   the evidence in this folder is reproducible on every push.
4. **Nicer document management**: search, sort, and a proper delete confirmation dialog.
