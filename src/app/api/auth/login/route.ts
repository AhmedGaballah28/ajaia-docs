import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authenticate } from "@/lib/documents";
import { SESSION_COOKIE, SESSION_MAX_AGE, createSessionToken } from "@/lib/session";

export const runtime = "nodejs";

/** Form POST so sign-in works without JavaScript. */
export async function POST(request: Request) {
  const form = await request.formData();
  const email = form.get("email");
  const password = form.get("password");
  const url = new URL(request.url);

  try {
    const user = authenticate(getDb(), email, password);
    const response = NextResponse.redirect(new URL("/", url.origin), { status: 303 });
    response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
      // Only mark the cookie Secure when the request really arrived over HTTPS,
      // so `npm start` over plain HTTP (localhost or a LAN IP) can still sign in.
      secure: url.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https",
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not sign in.";
    const redirect = new URL("/login", url.origin);
    redirect.searchParams.set("error", message);
    if (typeof email === "string") redirect.searchParams.set("email", email);
    return NextResponse.redirect(redirect, { status: 303 });
  }
}
