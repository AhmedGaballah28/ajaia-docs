/** Sample documents inserted on first boot so a reviewer lands on real content. */
export const WELCOME_HTML = `<h1>Ajaia Docs</h1>
<p>A small, deliberate document editor. This document was created by the seed script so you have something to open, format and share.</p>
<h2>What works</h2>
<ul>
<li><strong>Rich text</strong> — bold, italic, underline, headings, bulleted and numbered lists.</li>
<li><strong>Import</strong> — upload a <code>.txt</code>, <code>.md</code> or <code>.docx</code> file and it becomes a new editable document.</li>
<li><strong>Sharing</strong> — the owner grants another user <em>viewer</em> or <em>editor</em> access.</li>
<li><strong>Persistence</strong> — content, formatting and shares are stored in SQLite and survive a restart.</li>
</ul>
<h2>Try this</h2>
<ol>
<li>Select this sentence and make it bold.</li>
<li>Open <strong>Share</strong> and add <strong>sara@ajaia.demo</strong> as an editor.</li>
<li>Sign in as Sara in a second browser window and look under “Shared with me”.</li>
</ol>
<p>Editing saves automatically, and the toolbar shows when the last save happened.</p>`;

export const MEETING_HTML = `<h1>Sprint 12 — meeting notes</h1>
<p><em>Owner: Sara Mansour. Shared with Ahmed as a read-only document.</em></p>
<h2>Decisions</h2>
<ul>
<li>Scope the editor to formatting, import and sharing — no real-time collaboration.</li>
<li>SQLite with a single writer; documents are stored as HTML.</li>
</ul>
<h2>Next steps</h2>
<ol>
<li>Write the architecture note.</li>
<li>Record a short walkthrough.</li>
</ol>`;
