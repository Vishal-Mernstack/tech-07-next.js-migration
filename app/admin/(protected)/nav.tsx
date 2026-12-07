"use client";
import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  FolderTree,
  Gauge,
  Image,
  Inbox,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  Tags,
  Wrench,
  ClipboardList,
} from "lucide-react";

const links = [
  ["Dashboard", "/admin", Gauge],
  ["Products", "/admin/products", Package],
  ["Brands", "/admin/brands", Tags],
  ["Categories", "/admin/categories", FolderTree],
  ["Services", "/admin/services", Wrench],
  ["Repairs", "/admin/repairs", ClipboardList],
  ["Enquiries", "/admin/enquiries", Inbox],
  ["Media", "/admin/media", Image],
  ["Settings", "/admin/settings", Settings],
  ["Security", "/admin/security", ShieldCheck],
  ["Activity", "/admin/activity", Activity],
] as const;
export function AdminNav({ brand }: { brand: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  return (
    <aside className={"admin-sidebar" + (collapsed ? " collapsed" : "") + (open ? " open" : "")}>
      <div className="sidebar-heading">
        <div className="sidebar-brand">
          {brand}
          <small>ADMIN WORKSPACE</small>
        </div>
        <button
          className="icon-button admin-desktop-toggle"
          aria-label="Toggle sidebar"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          <Menu size={21} />
        </button>
        <button
          className="icon-button admin-mobile-toggle"
          aria-label="Toggle admin navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Menu size={21} />
        </button>
      </div>
      <nav aria-label="Admin navigation">
        {links.map(([label, href, Icon]) => {
          const selected = path === href || (href !== "/admin" && path.startsWith(href + "/"));
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              aria-label={label}
              aria-current={selected ? "page" : undefined}
              title={label}
              onClick={() => setOpen(false)}
            >
              <Icon size={19} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
