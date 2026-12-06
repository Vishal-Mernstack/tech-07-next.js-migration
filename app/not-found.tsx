import Link from "next/link";
export default function NotFound() {
  return (
    <section className="wrap section narrow">
      <h1>Page not found</h1>
      <p>This page may have moved or the listing may be unavailable.</p>
      <Link className="button" href="/">
        Back to TECH 07
      </Link>
    </section>
  );
}
