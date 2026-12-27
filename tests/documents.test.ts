import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DEMO_PASSWORD, openDatabase, type DB } from "../src/lib/db";
import {
  authenticate,
  createDocument,
  deleteDocument,
  getDocument,
  importDocument,
  listDocuments,
  listShares,
  shareDocument,
  unshareDocument,
  updateDocument,
} from "../src/lib/documents";
import { markdownToHtml, textToHtml } from "../src/lib/import";
import { ForbiddenError, NotFoundError, ValidationError } from "../src/lib/errors";

let db: DB;
let ahmed: number;
let sara: number;
let omar: number;

beforeAll(() => {
  db = openDatabase(":memory:");
  ahmed = authenticate(db, "ahmed@ajaia.demo", DEMO_PASSWORD).id;
  sara = authenticate(db, "sara@ajaia.demo", DEMO_PASSWORD).id;
  omar = authenticate(db, "omar@ajaia.demo", DEMO_PASSWORD).id;
});

afterAll(() => db.close());

describe("seeded demo accounts", () => {
  it("signs in a seeded user and rejects a wrong password", () => {
    expect(authenticate(db, "sara@ajaia.demo", DEMO_PASSWORD).name).toBe("Sara Mansour");
    expect(() => authenticate(db, "sara@ajaia.demo", "wrong-password")).toThrow(/do not match/);
    expect(() => authenticate(db, "nobody@ajaia.demo", DEMO_PASSWORD)).toThrow(/do not match/);
  });

  it("seeds a document owned by one user and shared to another", () => {
    const { owned, shared } = listDocuments(db, sara);
    expect(owned.map((d) => d.title)).toContain("Sprint 12 — meeting notes");
    expect(shared.map((d) => d.id)).toContain("doc-welcome");
    expect(shared.find((d) => d.id === "doc-welcome")?.access).toBe("editor");
  });
});

describe("creating and editing", () => {
  it("creates, renames and saves content, keeping formatting", () => {
    const doc = createDocument(db, ahmed, { title: "  Quarterly   plan  " });
    expect(doc.title).toBe("Quarterly plan");
    expect(doc.access).toBe("owner");

    const html = "<h1>Q1</h1><p><strong>Bold</strong> and <em>italic</em> and <u>underline</u></p><ul><li><p>one</p></li></ul>";
    updateDocument(db, doc.id, ahmed, { title: "Quarterly plan v2", contentHtml: html });

    const reopened = getDocument(db, doc.id, ahmed);
    expect(reopened.title).toBe("Quarterly plan v2");
    expect(reopened.contentHtml).toBe(html);
    expect(reopened.excerpt).toContain("Bold");
  });

  it("rejects an empty title and an empty update", () => {
    const doc = createDocument(db, ahmed, {});
    expect(() => updateDocument(db, doc.id, ahmed, { title: "   " })).toThrow(ValidationError);
    expect(() => updateDocument(db, doc.id, ahmed, {})).toThrow(ValidationError);
  });

  it("returns 404 for a document that does not exist", () => {
    expect(() => getDocument(db, "no-such-doc", ahmed)).toThrow(NotFoundError);
  });
});

describe("sharing and permissions", () => {
  it("lets the owner share, and the shared user then sees and edits the document", () => {
    const doc = createDocument(db, ahmed, { title: "Shared brief", contentHtml: "<p>v1</p>" });
    expect(() => getDocument(db, doc.id, omar)).toThrow(ForbiddenError);

    shareDocument(db, doc.id, ahmed, { email: "omar@ajaia.demo", role: "editor" });

    const asOmar = getDocument(db, doc.id, omar);
    expect(asOmar.access).toBe("editor");
    expect(listDocuments(db, omar).shared.map((d) => d.id)).toContain(doc.id);

    updateDocument(db, doc.id, omar, { contentHtml: "<p>v2 by omar</p>" });
    expect(getDocument(db, doc.id, ahmed).contentHtml).toBe("<p>v2 by omar</p>");
  });

  it("blocks a viewer from editing but lets them read", () => {
    const doc = createDocument(db, ahmed, { contentHtml: "<p>read only</p>" });
    shareDocument(db, doc.id, ahmed, { email: "sara@ajaia.demo", role: "viewer" });

    expect(getDocument(db, doc.id, sara).access).toBe("viewer");
    expect(() => updateDocument(db, doc.id, sara, { contentHtml: "<p>hacked</p>" })).toThrow(
      /read-only/,
    );
  });

  it("only lets the owner share, change roles or delete", () => {
    const doc = createDocument(db, ahmed, {});
    shareDocument(db, doc.id, ahmed, { email: "sara@ajaia.demo", role: "editor" });

    expect(() => shareDocument(db, doc.id, sara, { email: "omar@ajaia.demo", role: "editor" })).toThrow(
      ForbiddenError,
    );
    expect(() => deleteDocument(db, doc.id, sara)).toThrow(ForbiddenError);
    expect(() => shareDocument(db, doc.id, ahmed, { email: "ghost@ajaia.demo", role: "editor" })).toThrow(
      NotFoundError,
    );
    expect(() => shareDocument(db, doc.id, ahmed, { email: "omar@ajaia.demo", role: "owner" })).toThrow(
      ValidationError,
    );
  });

  it("updates an existing share instead of duplicating it, and can revoke access", () => {
    const doc = createDocument(db, ahmed, {});
    shareDocument(db, doc.id, ahmed, { email: "omar@ajaia.demo", role: "editor" });
    shareDocument(db, doc.id, ahmed, { email: "omar@ajaia.demo", role: "viewer" });

    const shares = listShares(db, doc.id, ahmed);
    expect(shares.filter((s) => s.email === "omar@ajaia.demo")).toHaveLength(1);
    expect(shares[0].role).toBe("viewer");

    unshareDocument(db, doc.id, ahmed, omar);
    expect(listShares(db, doc.id, ahmed)).toHaveLength(0);
    expect(() => getDocument(db, doc.id, omar)).toThrow(ForbiddenError);
  });
});

describe("file import", () => {
  it("converts Markdown headings, lists and inline styles to HTML", () => {
    const html = markdownToHtml("# Title\n\nSome **bold** and *italic* text.\n\n- one\n- two\n\n1. first\n2. second");
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic</em>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<ol>");
    expect(html.match(/<li>/g)).toHaveLength(4);
  });

  it("turns plain text into paragraphs and escapes markup", () => {
    const html = textToHtml("First paragraph\nstill first.\n\nSecond <script>alert(1)</script>");
    expect(html).toBe(
      "<p>First paragraph<br />still first.</p>\n<p>Second &lt;script&gt;alert(1)&lt;/script&gt;</p>",
    );
  });

  it("creates a document from an uploaded .md file, titled from the filename", async () => {
    const doc = await importDocument(db, ahmed, "project-notes.md", Buffer.from("# Notes\n\n- a\n- b"));
    expect(doc.title).toBe("project notes");
    expect(doc.contentHtml).toContain("<h1>Notes</h1>");
    expect(doc.access).toBe("owner");
  });

  it("refuses an unsupported file type and an empty file", async () => {
    await expect(importDocument(db, ahmed, "photo.png", Buffer.from("not really a png"))).rejects.toThrow(
      /Unsupported file type/,
    );
    await expect(importDocument(db, ahmed, "empty.txt", Buffer.alloc(0))).rejects.toThrow(/empty/);
  });
});

describe("persistence across a restart", () => {
  it("keeps documents and shares after the database file is reopened", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ajaia-test-"));
    const file = path.join(dir, "app.db");

    const first = openDatabase(file);
    const owner = authenticate(first, "ahmed@ajaia.demo", DEMO_PASSWORD).id;
    const doc = createDocument(first, owner, { title: "Survives restart", contentHtml: "<p>kept</p>" });
    shareDocument(first, doc.id, owner, { email: "sara@ajaia.demo", role: "viewer" });
    first.close();

    const second = openDatabase(file);
    const again = authenticate(second, "ahmed@ajaia.demo", DEMO_PASSWORD).id;
    const reloaded = getDocument(second, doc.id, again);
    expect(reloaded.title).toBe("Survives restart");
    expect(reloaded.contentHtml).toBe("<p>kept</p>");
    expect(listShares(second, doc.id, again)[0].email).toBe("sara@ajaia.demo");
    // Seeding is idempotent: reopening does not duplicate the sample documents.
    expect(second.prepare("SELECT COUNT(*) AS n FROM documents WHERE id = 'doc-welcome'").get()).toEqual({
      n: 1,
    });
    second.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
