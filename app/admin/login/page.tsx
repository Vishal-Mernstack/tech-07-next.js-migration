import { redirect } from "next/navigation";
import { login } from "@/app/actions";
import { defaultSettings } from "@/lib/content";
import { settings } from "@/lib/db";
import { currentAdmin } from "@/lib/security";
import { ActionForm } from "@/lib/form-ui";
import { Brand } from "@/lib/store-ui";
export default async function Login() {
  if (await currentAdmin()) redirect("/admin");
  const config = await settings().catch(() => defaultSettings);
  return (
    <main className="login">
      <section className="form-panel">
        <Brand config={config} />
        <h1>Administrator sign-in</h1>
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
      </section>
    </main>
  );
}
