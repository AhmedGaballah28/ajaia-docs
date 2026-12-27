import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { deleteDocument, getDocument, updateDocument } from "@/lib/documents";
import { jsonError } from "@/lib/api";
import { requireUser } from "@/lib/session";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    return NextResponse.json(getDocument(getDb(), id, user.id));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as
      | { title?: unknown; contentHtml?: unknown }
      | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Send a JSON body." }, { status: 400 });
    }
    const doc = updateDocument(getDb(), id, user.id, body);
    return NextResponse.json(doc);
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    deleteDocument(getDb(), id, user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
