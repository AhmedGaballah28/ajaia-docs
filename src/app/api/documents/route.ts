import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createDocument, listDocuments } from "@/lib/documents";
import { jsonError } from "@/lib/api";
import { requireUser } from "@/lib/session";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json(listDocuments(getDb(), user.id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    let body: { title?: unknown; contentHtml?: unknown } = {};
    if (request.headers.get("content-type")?.includes("application/json")) {
      body = await request.json().catch(() => ({}));
    }
    const doc = createDocument(getDb(), user.id, body);
    return NextResponse.json(doc, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
