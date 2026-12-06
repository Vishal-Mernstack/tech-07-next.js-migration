import { logout } from "@/app/actions";
import { requireAdmin } from "@/lib/security";
import { settings } from "@/lib/db";
import { Brand } from "@/lib/store-ui";
import { AdminNav } from "./nav";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const actor = await requireAdmin();
  const config = await settings();
  return (
    <div className="admin-shell">
      <AdminNav brand={<Brand config={config} />} />
      <div className="admin-content">
        <header className="admin-top">
          <span>{actor}</span>
          <form action={logout}>
            <button className="button outline small" type="submit">
              Sign out
            </button>
          </form>
        </header>
        <main id="admin-main" className="admin-main">
          {children}
        </main>
      </div>
    </div>
  );
}
