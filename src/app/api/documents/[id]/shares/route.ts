import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { listShares, shareDocument, unshareDocument } from "@/lib/documents";
import { jsonError } from "@/lib/api";
import { requireUser } from "@/lib/session";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    return NextResponse.json({ shares: listShares(getDb(), id, user.id) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as { email?: unknown; role?: unknown };
    const share = shareDocument(getDb(), id, user.id, body);
    return NextResponse.json({ share }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const userId = Number(new URL(request.url).searchParams.get("userId"));
    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json({ error: "A valid userId query parameter is required." }, { status: 400 });
    }
    unshareDocument(getDb(), id, user.id, userId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
