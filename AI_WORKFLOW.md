# AI workflow

Short and honest, because the point of this file is to show how I work rather than to impress.

## What I used

- **An AI coding agent (Claude, in an agentic CLI with file and terminal access)** for the bulk of
  the implementation: scaffolding the Next.js app, the SQLite schema and service layer, the TipTap
  editor component, the share panel, the API routes, the tests and the first draft of this
  documentation.
- **The browser** (headless Chrome driven by a script) to test the running app end to end and to
  produce the screenshots.
- No AI was involved in the actual deployment target choice beyond a quick sanity check of Render's
  free-tier limits (no card, ephemeral disk).

## Where it sped things up

- **Boilerplate that has one correct shape.** Route handlers, the `better-sqlite3` schema and the
  `scrypt` password helpers were written in one pass. This is the part where an agent saves the most
  time and introduces the least risk, because the shape is conventional.
- **The Markdown importer and its tests.** Going from "convert headings, lists and inline styles" to
  a tested function was fast; the interesting part (what counts as a list item) was settled by
  writing the test first.
- **End-to-end verification.** Writing a browser script that signs in, formats text, imports a file,
  shares a document, switches user and re-checks everything after a restart is tedious by hand. As a
  script it runs in about 20 seconds and can be re-run after every change.

## What I changed or rejected from the AI output

- **Editor dependencies.** The first draft added `@tiptap/extension-underline` next to StarterKit.
  StarterKit v3 already bundles Underline, so that would have registered the extension twice.
  Removed it.
- **A sticky toolbar.** It looked fine until the document got long: the sticky bar overlapped the
  first line of content. Dropped the sticky positioning rather than papering over it with a spacer.
- **A placeholder that never appeared.** The first version styled `data-placeholder` in CSS without
  enabling TipTap's Placeholder extension, so an empty document showed nothing. Added the extension
  and matched the CSS to the class it actually sets (`is-empty`).
- **Session cookie always marked `Secure`.** Correct on a TLS host, but it silently breaks sign-in
  when someone runs `npm start` over plain HTTP on a LAN address. Now `Secure` is set only when the
  request actually arrived over HTTPS.
- **An absolute redirect after sign-in.** `NextResponse.redirect(new URL("/", request.url))` works on
  localhost and breaks on Render, where `request.url` is the container's internal `0.0.0.0:10000` — the
  browser follows it and gets "refused to connect". Found by testing the deployed app, not the local one;
  now a relative `Location` header with a regression test.
- **A full Markdown parser dependency.** Rejected: a small subset converter is less code, easier to
  test, and does not drag in its own HTML sanitiser that would then need auditing.
- **Real-time collaboration.** Explicitly out of scope for this task; I did not want a websocket
  layer that half-works. The architecture note says what it would take.
- **Generic "rich text" storage.** The agent's first instinct was a JSON document tree. HTML in one
  column is simpler to save and reopen, and the cost (no merge, last write wins) is acceptable
  without collaboration.

## How correctness and UX were verified

1. **Unit/integration tests** (`npm test`, 17 tests) against the real service layer: ownership,
   viewer vs editor, share updates replacing duplicates, revocation, 404 vs 403, validation,
   import conversions, and persistence across a database reopen.
2. **A real browser run** against the production build: sign in, create a document, apply bold,
   italic, underline, a heading, a bulleted list and a numbered list, confirm the saved HTML, upload
   a `.md` file and confirm the imported structure, upload a `.png` and confirm it is rejected with a
   clear message, share with a second user, sign in as that user, open the shared document, edit it
   as an editor, open a document shared read-only and confirm the editor is not editable, then
   restart the server and confirm the title, formatting, share and both users' edits are unchanged.
   Screenshots of each step are in `screenshots/`.
3. **Reading the code back.** The permission checks are the part I re-read line by line, because
   that is where a plausible-looking mistake (a viewer who can write) would be embarrassing.

## What I would tell a reviewer

The AI wrote a lot of this code. What I brought was the scope, the access model, the decision to
keep the Markdown subset small, the call to drop sticky toolbars and half-working features, and the
insistence on testing the running app in a browser rather than trusting the build passing.
