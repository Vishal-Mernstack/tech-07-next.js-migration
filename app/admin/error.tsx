"use client";

import Link from "next/link";
export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="login">
      <section className="form-panel" role="alert">
        <h1>Admin workspace unavailable</h1>
        <p>We could not complete this request. Check your connection and try again.</p>
        <div className="button-row">
          <button className="button" onClick={reset}>
            Try again
          </button>
          <Link className="button outline" href="/admin/login">
            Return to sign-in
          </Link>
        </div>
      </section>
    </main>
  );
}
