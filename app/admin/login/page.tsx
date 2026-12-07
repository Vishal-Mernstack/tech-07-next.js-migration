import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { login } from "@/app/actions";
import { defaultSettings } from "@/lib/content";
import { hasDatabase, settings } from "@/lib/db";
import { currentAdmin } from "@/lib/security";
import { ActionForm } from "@/lib/form-ui";
import { Brand } from "@/lib/store-ui";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ changed?: string }>;
}) {
  const { changed } = await searchParams;
  if (await currentAdmin()) redirect("/admin");
  const config = await settings().catch(() => defaultSettings);
  return (
    <main className="login">
      <section className="form-panel">
        <Link className="text-link login-back" href="/">
          <ArrowLeft size={16} /> Back to storefront
        </Link>
        <Brand config={config} />
        <div className="login-description">
          <span className="login-security">
            <ShieldCheck size={17} /> STAFF ACCESS ONLY
          </span>
          <h1>Administrator sign-in</h1>
          <p className="muted">
            Sign in to manage products, inventory, repair bookings and customer enquiries.
          </p>
        </div>
        {changed === "1" && (
          <p className="notice success" role="status">
            Password changed. Sign in with your new password.
          </p>
        )}
        {!hasDatabase() ? (
          <p className="notice error" role="alert">
            Administrator sign-in is not configured yet. Contact the site administrator to complete
            setup.
          </p>
        ) : (
          <ActionForm action={login} className="stack" label="Sign in">
            <label>
              Email
              <input type="email" name="email" autoComplete="username" required />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                maxLength={256}
              />
            </label>
          </ActionForm>
        )}
        <p className="login-footer">Access is restricted to authorized TECH 07 staff.</p>
      </section>
    </main>
  );
}
