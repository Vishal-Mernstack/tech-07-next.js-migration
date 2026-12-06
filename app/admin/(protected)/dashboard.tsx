import { collection, publicProducts } from "@/lib/db";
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
  const [total, published, inStock, outOfStock, brandRows, statusRows, dailyRows, newEnquiries] =
    await Promise.all([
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
    ]);
  const counts = new Map(statusRows.map((row) => [row._id, row.count]));
  const count = (status: string) => counts.get(status) ?? 0;
  const days = new Map(dailyRows.map((row) => [row._id, row.count]));
  const dateKey = new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone: timezone });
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
  return (
    <>
      <h1>Dashboard</h1>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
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
