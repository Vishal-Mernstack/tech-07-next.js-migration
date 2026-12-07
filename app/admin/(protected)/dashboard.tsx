import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  Inbox,
  Package,
  Plus,
  Settings,
  Image as ImageIcon,
  ExternalLink,
} from "lucide-react";
import { collection, publicProducts, settings } from "@/lib/db";
import { repairStatuses } from "@/lib/content";

function Chart({ title, items }: { title: string; items: { label: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <section className="admin-panel chart">
      <h2>{title}</h2>
      {items.length ? (
        <ul>
          {items.map((item) => (
            <li key={item.label}>
              <span>{item.label}</span>
              <meter min={0} max={max} value={item.count} aria-label={item.label + " count"} />
              <strong>{item.count}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p>No records yet.</p>
      )}
    </section>
  );
}
export async function Dashboard() {
  const [products, repairs, enquiries] = await Promise.all([
    collection("products"),
    collection("repairs"),
    collection("enquiries"),
  ]);
  const month = new Date(new Date().getTime() - 29 * 86_400_000);
  const timezone = "Asia/Kolkata";
  const [
    total,
    published,
    inStock,
    outOfStock,
    brandRows,
    statusRows,
    dailyRows,
    newEnquiries,
    demo,
    unpriced,
    unconfirmedStock,
    recentRepairs,
    recentEnquiries,
    config,
  ] = await Promise.all([
    products.countDocuments({ archived: false }),
    products.countDocuments(publicProducts),
    products.countDocuments({ archived: false, availability: "In Stock" }),
    products.countDocuments({ archived: false, availability: "Out of Stock" }),
    products
      .aggregate<{ _id: string; count: number }>([
        { $match: { archived: false } },
        { $group: { _id: "$brand", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ])
      .toArray(),
    repairs
      .aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ])
      .toArray(),
    repairs
      .aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: new Date(month.getTime() - 86_400_000) } } },
        {
          $group: {
            _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone } },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    enquiries.countDocuments({ status: "New" }),
    products.countDocuments({ ...publicProducts, sample: true }),
    products.countDocuments({ ...publicProducts, price: null }),
    products.countDocuments({ ...publicProducts, availability: "Check Availability" }),
    repairs.find().sort({ createdAt: -1 }).limit(5).toArray(),
    enquiries.find().sort({ createdAt: -1 }).limit(5).toArray(),
    settings(),
  ]);
  const counts = new Map(statusRows.map((row) => [row._id, row.count]));
  const count = (status: string) => counts.get(status) ?? 0;
  const days = new Map(dailyRows.map((row) => [row._id, row.count]));
  const dateKey = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: timezone,
  });
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: timezone,
  });
  const daily = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(month.getTime() + i * 86_400_000);
    return { label: dateLabel.format(date), count: days.get(dateKey.format(date)) ?? 0 };
  });
  const stats = [
    ["Total products", total],
    ["Published products", published],
    ["Products in stock", inStock],
    ["Out-of-stock products", outOfStock],
    ["Total repair requests", statusRows.reduce((sum, item) => sum + item.count, 0)],
    [
      "Pending repairs",
      repairStatuses
        .filter((value) => !["Repair In Progress", "Completed", "Cancelled"].includes(value))
        .reduce((sum, value) => sum + count(value), 0),
    ],
    ["Repairs in progress", count("Repair In Progress")],
    ["Completed repairs", count("Completed")],
    ["New customer enquiries", newEnquiries],
  ] as const;
  const shortcuts = [
    {
      label: "Add product",
      detail: "Create a new catalogue listing",
      href: "/admin/products/new",
      icon: Plus,
    },
    {
      label: "Manage products",
      detail: "Update pricing and inventory",
      href: "/admin/products",
      icon: Package,
    },
    {
      label: "Repair queue",
      detail: "Review requests and update progress",
      href: "/admin/repairs",
      icon: ClipboardList,
    },
    {
      label: "Customer enquiries",
      detail: "Respond to customer messages",
      href: "/admin/enquiries",
      icon: Inbox,
    },
  ];
  const dateTime = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  });
  return (
    <>
      <div className="admin-welcome">
        <div>
          <p className="admin-eyebrow">TECH 07 / STORE MANAGEMENT</p>
          <h1>Dashboard</h1>
          <p>Manage your catalogue, repair requests and customer enquiries in one place.</p>
        </div>
        <Link className="button small" href="/admin/products/new">
          <Plus size={18} /> New product
        </Link>
      </div>
      <section aria-label="Store statistics" className="stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </section>
      <section className="admin-shortcuts" aria-label="Quick actions">
        {shortcuts.map(({ label, detail, href, icon: Icon }) => (
          <Link href={href} key={href} className="admin-shortcut">
            <span className="shortcut-icon">
              <Icon size={20} />
            </span>
            <span>
              <strong>{label}</strong>
              <small>{detail}</small>
            </span>
            <ArrowRight size={17} className="shortcut-arrow" />
          </Link>
        ))}
      </section>
      <section className="admin-panel launch-panel">
        <div className="panel-heading">
          <h2>Catalogue readiness</h2>
          <Link className="text-link" href="/admin/products">
            Review catalogue <ArrowRight size={16} />
          </Link>
        </div>
        <p className="muted">
          Confirm listings, prices and availability with the shop before advertising them.
        </p>
        <div className="readiness-grid">
          <div>
            <strong>{demo}</strong>
            <span>Published demo listings</span>
          </div>
          <div>
            <strong>{unpriced}</strong>
            <span>Published without price</span>
          </div>
          <div>
            <strong>{unconfirmedStock}</strong>
            <span>Published with unconfirmed stock</span>
          </div>
        </div>
        <div className="button-row">
          <Link className="button outline small" href="/admin/media">
            <ImageIcon size={16} /> Upload product photos
          </Link>
          <Link className="button outline small" href="/admin/settings">
            <Settings size={16} /> {config.logo ? "Store settings" : "Set store logo"}
          </Link>
          <Link className="button outline small" href="/" target="_blank" rel="noreferrer">
            <ExternalLink size={16} /> View storefront
          </Link>
        </div>
      </section>
      <div className="admin-recent-grid">
        <section className="admin-panel">
          <div className="panel-heading">
            <h2>Recent repairs</h2>
            <Link className="text-link" href="/admin/repairs">
              View all
            </Link>
          </div>
          {recentRepairs.length ? (
            <ul className="recent-list">
              {recentRepairs.map((item) => (
                <li key={item.reference}>
                  <Link href={"/admin/repairs?q=" + encodeURIComponent(item.reference)}>
                    <strong>
                      {item.brand} {item.model}
                    </strong>
                    <small>
                      {item.name} · {dateTime.format(item.createdAt)}
                    </small>
                  </Link>
                  <span className="status">{item.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No repair requests yet. New online bookings will appear here.</p>
          )}
        </section>
        <section className="admin-panel">
          <div className="panel-heading">
            <h2>Recent enquiries</h2>
            <Link className="text-link" href="/admin/enquiries">
              View all
            </Link>
          </div>
          {recentEnquiries.length ? (
            <ul className="recent-list">
              {recentEnquiries.map((item) => (
                <li key={item._id.toHexString()}>
                  <div>
                    <strong>{item.name}</strong>
                    <small>{dateTime.format(item.createdAt)}</small>
                  </div>
                  <span className="status">{item.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">
              No customer enquiries yet. Contact form submissions will appear here.
            </p>
          )}
        </section>
      </div>
      <div className="chart-grid">
        <Chart
          title="Products by brand"
          items={brandRows.map((row) => ({ label: row._id, count: row.count }))}
        />
        <Chart
          title="Repairs by status"
          items={repairStatuses.map((label) => ({ label, count: count(label) }))}
        />
      </div>
      <Chart title="Repair requests over the last 30 days" items={daily} />
    </>
  );
}
