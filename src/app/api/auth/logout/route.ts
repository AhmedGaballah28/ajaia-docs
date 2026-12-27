import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";
import { redirectResponse } from "@/lib/redirect";

export const runtime = "nodejs";

export async function POST() {
  const response = redirectResponse("/login");
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`,
  );
  return response;
}
