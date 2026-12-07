import Link from "next/link";
import { LogOut, ExternalLink, ShieldCheck } from "lucide-react";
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
          <div className="admin-identity">
            <ShieldCheck size={19} />
            <span>
              <strong>Administrator</strong>
              <small>{actor}</small>
            </span>
          </div>
          <div className="admin-top-actions">
            <Link className="button outline small" href="/" target="_blank" rel="noreferrer">
              <ExternalLink size={16} /> <span>View site</span>
            </Link>
            <form action={logout}>
              <button className="button outline small" type="submit">
                <LogOut size={16} /> Sign out
              </button>
            </form>
          </div>
        </header>
        <main id="admin-main" className="admin-main">
          {children}
        </main>
      </div>
    </div>
  );
}
