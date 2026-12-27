# Walkthrough script (3–5 minutes)

Record at 1280×720 or larger, in one take if possible. Have two browser windows ready: one normal,
one private (for the second user). Start on the dashboard as `ahmed@ajaia.demo` / `ajaia1234`.

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:20 | Sign-in page, then the dashboard | "This is Ajaia Docs. It's a small collaborative editor: Next.js, TipTap for rich text, SQLite for storage. There are three seeded accounts and the password is on the page, so you can sign in as either user." |
| 0:20–0:40 | Dashboard, pointing at the two sections | "The dashboard separates documents I own from documents shared with me, and each shared document shows the access I have — editor or viewer. Two sample documents are seeded." |
| 0:40–1:20 | **New document** → rename to "Q1 engineering brief" → type a line → make it H1 → add a sentence → select a line, **Bold**, another line **Italic**, another **Underline** → bulleted list with two items → numbered list with two items | "Creating a document drops me straight into the editor. Formatting is the toolbar: bold, italic, underline, headings, both list types, undo and redo. It saves automatically about a second after I stop typing — the status on the right says saved." |
| 1:20–1:35 | Refresh the page | "After a refresh the title and the formatting are exactly as I left them, because the document is stored as HTML in SQLite." |
| 1:35–2:05 | Back to dashboard → **Import a file** → drag `sample-notes.md` in → the new document opens | "Import takes a `.txt`, `.md` or `.docx` file and turns it into a new editable document, titled from the filename. Headings, bold, italic and both list types survive the conversion." |
| 2:05–2:20 | Upload a `.png` (or any unsupported file) | "Anything else is rejected with a message that says which types are supported — here it is `.txt`, `.md` and `.docx`." |
| 2:20–2:50 | Open "Q1 engineering brief" → **Share** panel → pick Sara, "Can edit", **Share** | "Sharing is per document. The owner grants another user editor or viewer access — here I'm giving Sara editor access. The owner can change the role or revoke it later; nobody else can." |
| 2:50–3:25 | Switch to the private window → sign in as `sara@ajaia.demo` → dashboard shows "Shared with you" → open the document | "Signing in as Sara, the same document now appears under 'Shared with you' with an editor badge, and the content and formatting are identical." |
| 3:25–3:45 | As Sara, type a line, wait for "Saved" → sign back in as Ahmed, reload the document | "Sara can edit it, and her change is there when I come back to it as the owner." |
| 3:45–4:05 | As Ahmed open **Sprint 12 — meeting notes** (shared with him as viewer) | "The seeded document is shared with me read-only. The editor is not editable and there's a banner saying so — and the API rejects writes from a viewer regardless of the UI." |
| 4:05–4:25 | Terminal: stop the server, `npm start` again, reload the document | "Restarting the server changes nothing: documents, formatting and shares are all in SQLite. On the free hosting plan the disk is ephemeral, so the app reseeds the demo users on boot — that's in the README." |
| 4:25–4:45 | Terminal: `npm test` | "Fourteen tests cover the rules that matter: ownership versus sharing, viewer versus editor, role updates, revocation, validation and the import conversions — including one that reopens the database and checks the data is still there." |
| 4:45–5:00 | `ARCHITECTURE.md` on screen, then wrap | "What I left out on purpose: real-time collaboration, comments and version history. The architecture note explains those tradeoffs and what I'd build next — starting with Yjs for live editing." |

## Checklist before recording

- [ ] `npm install && npm run build && npm start` from a clean checkout (no `data/` folder) so the
      seed runs on camera.
- [ ] Browser zoom at 100%, bookmarks bar hidden, one clean window plus one private window.
- [ ] `sample-notes.md` ready on the desktop (any `.md` file works; make sure it has a heading and a
      list so the conversion is visible).
- [ ] A `.png` handy for the rejected-upload moment.
- [ ] Terminal font large enough to read on video.
