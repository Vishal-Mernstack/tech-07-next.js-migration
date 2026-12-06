import Link from "next/link";
import { availability, conditions } from "./content";
import { queryValue, type Query } from "./catalogue";
export function CatalogueFilters({
  query,
  terms,
  admin = false,
}: {
  query: Query;
  terms: { brands: string[]; categories: string[] };
  admin?: boolean;
}) {
  const path = admin ? "/admin/products" : "/products";
  const selects = [
    ["brand", "Brand", terms.brands],
    ["category", "Category", terms.categories],
    ["condition", "Condition", conditions],
    ["availability", "Availability", availability],
    ...(admin ? [["state", "Publication", ["published", "draft", "archived"]] as const] : []),
  ] as const;
  return (
    <form action={path} className="filters" aria-label="Filter catalogue">
      <label className="filter-search">
        Search products
        <input
          type="search"
          name="q"
          defaultValue={queryValue(query, "q")}
          placeholder={admin ? "Name or SKU" : "Search by product name"}
        />
      </label>
      {selects.map(([name, label, options]) => (
        <label key={name}>
          {label}
          <select name={name} defaultValue={queryValue(query, name)}>
            <option value="">All</option>
            {options.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      ))}
      <label>
        Min. price (₹)
        <input
          type="number"
          name="min"
          min="0"
          step=".01"
          defaultValue={queryValue(query, "min")}
        />
      </label>
      <label>
        Max. price (₹)
        <input
          type="number"
          name="max"
          min="0"
          step=".01"
          defaultValue={queryValue(query, "max")}
        />
      </label>
      <label>
        Sort by
        <select name="sort" defaultValue={queryValue(query, "sort") || "newest"}>
          <option value="newest">Newest</option>
          <option value="name">Name A–Z</option>
          <option value="low">Price low to high</option>
          <option value="high">Price high to low</option>
        </select>
      </label>
      <div className="button-row filter-buttons">
        <button className="button small" type="submit">
          Apply filters
        </button>
        <Link className="text-link" href={path}>
          Clear
        </Link>
      </div>
    </form>
  );
}
export function Pagination({
  path,
  query,
  page,
  pages,
}: {
  path: string;
  query: Query;
  page: number;
  pages: number;
}) {
  if (pages <= 1) return null;
  function href(next: number) {
    const params = new URLSearchParams(
      Object.entries(query).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string" && Boolean(entry[1]),
      ),
    );
    params.set("page", String(next));
    return path + "?" + params;
  }
  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 && (
        <Link className="button outline small" href={href(page - 1)}>
          Previous
        </Link>
      )}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages && (
        <Link className="button outline small" href={href(page + 1)}>
          Next
        </Link>
      )}
    </nav>
  );
}
