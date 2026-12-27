import { getDb } from "@/lib/db";
import { authenticate } from "@/lib/documents";
import { SESSION_COOKIE, SESSION_MAX_AGE, createSessionToken } from "@/lib/session";
import { redirectResponse } from "@/lib/redirect";

export const runtime = "nodejs";

/** Form POST so sign-in works without JavaScript. */
export async function POST(request: Request) {
  const form = await request.formData();
  const email = form.get("email");
  const password = form.get("password");
  const url = new URL(request.url);
  const overHttps =
    url.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https" ||
    url.hostname !== "localhost";

  try {
    const user = authenticate(getDb(), email, password);
    // Everything here is a relative redirect on purpose: behind a proxy
    // request.url is the container's internal address (http://0.0.0.0:10000 on
    // Render), and redirecting there sends the browser to an unreachable host.
    const response = redirectResponse("/");
    response.headers.append(
      "Set-Cookie",
      [
        `${SESSION_COOKIE}=${createSessionToken(user.id)}`,
        "Path=/",
        `Max-Age=${SESSION_MAX_AGE}`,
        "HttpOnly",
        "SameSite=Lax",
        overHttps ? "Secure" : "",
      ]
        .filter(Boolean)
        .join("; "),
    );
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not sign in.";
    const params = new URLSearchParams({ error: message });
    if (typeof email === "string" && email) params.set("email", email);
    return redirectResponse(`/login?${params.toString()}`);
  }
}
