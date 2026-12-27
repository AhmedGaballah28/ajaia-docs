import Link from "next/link";
import { redirect } from "next/navigation";
import { DEMO_PASSWORD, SEED_USERS } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; email?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/");
  const params = await searchParams;

  return (
    <div className="container narrow">
      <div className="card login-card">
        <h1>Sign in to Ajaia Docs</h1>
        <p className="sub">Pick one of the demo accounts below - no sign-up needed.</p>

        {params.error ? <div className="alert error">{params.error}</div> : null}

        <form action="/api/auth/login" method="post">
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              defaultValue={params.email ?? "ahmed@ajaia.demo"}
              required
              autoComplete="username"
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              defaultValue={DEMO_PASSWORD}
              required
              autoComplete="current-password"
            />
          </label>
          <button className="btn primary" type="submit" style={{ width: "100%", justifyContent: "center" }}>
            Sign in
          </button>
        </form>

        <div className="demo-accounts">
          <h2>Demo accounts</h2>
          <table>
            <tbody>
              {SEED_USERS.map((u) => (
                <tr key={u.email}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                </tr>
              ))}
              <tr>
                <td>Password (all)</td>
                <td>{DEMO_PASSWORD}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <p className="footer-note">
        <Link href="/">Back to documents</Link>
      </p>
    </div>
  );
}
