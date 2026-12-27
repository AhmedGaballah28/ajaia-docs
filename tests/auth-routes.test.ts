import { beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * The sign-in form posts to these routes. The important guarantee is that the
 * redirect is relative: behind a proxy (Render) the request URL is the
 * container's internal address, and an absolute redirect to it is unreachable
 * from a browser.
 */
let loginPost: (request: Request) => Promise<Response>;
let logoutPost: (request: Request) => Promise<Response>;

beforeAll(async () => {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "ajaia-auth-"));
  ({ POST: loginPost } = await import("../src/app/api/auth/login/route"));
  ({ POST: logoutPost } = await import("../src/app/api/auth/logout/route"));
});

function formBody(email: string, password: string): FormData {
  const body = new FormData();
  body.set("email", email);
  body.set("password", password);
  return body;
}

describe("sign-in route", () => {
  it("redirects to a relative path after a valid sign-in and sets the session cookie", async () => {
    const request = new Request("http://0.0.0.0:10000/api/auth/login", {
      method: "POST",
      body: formBody("ahmed@ajaia.demo", "ajaia1234"),
    });
    const response = await loginPost(request);

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/");
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("ajaia_session=");
    expect(cookie).toContain("HttpOnly");
  });

  it("sends a failed sign-in back to the form with the reason", async () => {
    const request = new Request("http://0.0.0.0:10000/api/auth/login", {
      method: "POST",
      body: formBody("ahmed@ajaia.demo", "wrong-password"),
    });
    const response = await loginPost(request);

    expect(response.status).toBe(303);
    const location = response.headers.get("location") ?? "";
    expect(location.startsWith("/login?")).toBe(true);
    // URLSearchParams encodes spaces as "+", which decodeURIComponent leaves alone.
    const readable = decodeURIComponent(location).replace(/\+/g, " ");
    expect(readable).toContain("do not match a demo account");
  });
});

describe("sign-out route", () => {
  it("redirects to the login page and clears the cookie", async () => {
    const response = await logoutPost(new Request("http://0.0.0.0:10000/api/auth/logout", { method: "POST" }));
    expect(response.headers.get("location")).toBe("/login");
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("ajaia_session=;");
    expect(cookie).toContain("Max-Age=0");
  });
});
