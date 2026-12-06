import type { Filter, Sort } from "mongodb";
import { availability, conditions } from "./content.ts";
import { collection, hasDatabase, previewProducts, publicProducts, type Product } from "./db.ts";

export type Query = Record<string, string | string[] | undefined>;
export const queryValue = (query: Query, key: string, max = 120) => {
  const value = query[key];
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};
export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const sorts: Record<string, Sort> = {
  newest: { createdAt: -1, sku: 1 },
  name: { name: 1, sku: 1 },
  low: { price: 1, sku: 1 },
  high: { price: -1, sku: 1 },
};
const pageSize = 12;
export async function catalogue(query: Query, admin = false) {
  const q = queryValue(query, "q");
  const brand = queryValue(query, "brand");
  const category = queryValue(query, "category");
  const condition = conditions.find((value) => value === queryValue(query, "condition"));
  const stock = availability.find((value) => value === queryValue(query, "availability"));
  const state = queryValue(query, "state");
  const sort = Object.hasOwn(sorts, queryValue(query, "sort"))
    ? queryValue(query, "sort")
    : "newest";
  const price = ["min", "max"]
    .map((key) => queryValue(query, key, 12))
    .map((value) => (/^\d+(\.\d{1,2})?$/.test(value) ? Number(value) : null));
  const [min, max] = price;
  const requestedPage = Math.max(
    1,
    Math.min(100000, Math.floor(Number(queryValue(query, "page"))) || 1),
  );
  const offset = (total: number) =>
    (Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize))) - 1) * pageSize;
  let total: number;
  let products: Product[];

  if (!hasDatabase() && !admin) {
    const rows = previewProducts().filter(
      (row) =>
        row.name.toLowerCase().includes(q.toLowerCase()) &&
        (!brand || row.brand === brand) &&
        (!category || row.category === category) &&
        (!condition || row.condition === condition) &&
        (!stock || row.availability === stock) &&
        ((min === null && max === null) ||
          (row.price !== null &&
            (min === null || row.price >= min) &&
            (max === null || row.price <= max))),
    );
    if (sort === "name") rows.sort((a, b) => a.name.localeCompare(b.name));
    total = rows.length;
    products = rows.slice(offset(total), offset(total) + pageSize);
  } else {
    const filter: Filter<Product> = admin ? {} : { ...publicProducts };
    if (q) {
      const expression = new RegExp(escapeRegex(q), "i");
      if (admin) filter.$or = [{ name: expression }, { sku: expression }];
      else filter.name = expression;
    }
    if (brand) filter.brand = brand;
    if (category) filter.category = category;
    if (condition) filter.condition = condition;
    if (stock) filter.availability = stock;
    if (min !== null || max !== null)
      filter.price = {
        $ne: null,
        ...(min === null ? {} : { $gte: min }),
        ...(max === null ? {} : { $lte: max }),
      };
    if (admin && state === "archived") filter.archived = true;
    if (admin && state === "published") Object.assign(filter, publicProducts);
    if (admin && state === "draft") Object.assign(filter, { archived: false, published: false });

    const rows = await collection("products");
    total = await rows.countDocuments(filter);
    const skip = offset(total);
    if (sort === "low" || sort === "high") {
      products = await rows
        .aggregate<Product>([
          { $match: filter },
          { $set: { unpriced: { $eq: ["$price", null] } } },
          { $sort: { unpriced: 1, price: sort === "low" ? 1 : -1, sku: 1 } },
          { $skip: skip },
          { $limit: pageSize },
          { $unset: "unpriced" },
        ])
        .toArray();
    } else {
      products = await rows.find(filter).sort(sorts[sort]).skip(skip).limit(pageSize).toArray();
    }
  }
  return {
    products,
    total,
    page: offset(total) / pageSize + 1,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function findProduct(slug: string): Promise<Product | null> {
  if (!hasDatabase()) return previewProducts().find((row) => row.slug === slug) ?? null;
  return (await collection("products")).findOne({ ...publicProducts, slug });
}
export async function featuredProducts() {
  if (!hasDatabase()) return previewProducts().filter((row) => row.featured);
  return (await collection("products"))
    .find({ ...publicProducts, featured: true })
    .sort({ updatedAt: -1 })
    .limit(4)
    .toArray();
}
export async function relatedProducts(product: Product) {
  if (!hasDatabase())
    return previewProducts()
      .filter((row) => row.brand === product.brand && row.slug !== product.slug)
      .slice(0, 4);
  return (await collection("products"))
    .find({ ...publicProducts, brand: product.brand, slug: { $ne: product.slug } })
    .limit(4)
    .toArray();
}
