import Link from "next/link";
import type { PublicUser } from "@/lib/documents";

export function TopBar({ user }: { user?: PublicUser | null }) {
  return (
    <header className="topbar">
      <Link href="/" className="brand" style={{ color: "inherit" }}>
        <span className="dot">A</span>
        Ajaia Docs
      </Link>
      <nav>
        {user ? (
          <>
            <span className="who">{user.name}</span>
            <form action="/api/auth/logout" method="post" style={{ display: "inline" }}>
              <button className="btn ghost small" type="submit">
                Sign out
              </button>
            </form>
          </>
        ) : (
          <Link href="/login" className="btn small">
            Sign in
          </Link>
        )}
      </nav>
    </header>
  );
}
