import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { importDocument } from "@/lib/documents";
import { jsonError } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { MAX_UPLOAD_BYTES, validateUploadFile } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Attach a file in the “file” field." }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "That file is larger than 5 MB." }, { status: 422 });
    }
    validateUploadFile(file.name, file.size);
    const buffer = Buffer.from(await file.arrayBuffer());
    const doc = await importDocument(getDb(), user.id, file.name, buffer);
    return NextResponse.json(doc, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
