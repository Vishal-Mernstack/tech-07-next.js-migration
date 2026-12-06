import { productSchema } from "./validation.ts";
import type { z } from "zod";

type ProductInput = z.infer<typeof productSchema>;
export const columns = [
  "name",
  "sku",
  "slug",
  "brand",
  "category",
  "description",
  "images",
  "specifications",
  "variants",
  "originalPrice",
  "price",
  "stock",
  "condition",
  "availability",
  "featured",
  "published",
  "sample",
] as const;

export function readCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let closed = false;
  function addCell() {
    row.push(cell);
    cell = "";
    closed = false;
  }
  function addRow() {
    addCell();
    if (row.some(Boolean)) rows.push(row);
    row = [];
  }
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += char;
        i++;
      } else if (char === '"') {
        quoted = false;
        closed = true;
      } else cell += char;
    } else if (char === ",") addCell();
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      addRow();
    } else if (char === '"' && !cell && !closed) quoted = true;
    else if (closed || char === '"') throw new Error("CSV contains an invalid quoted field.");
    else cell += char;
  }
  if (quoted) throw new Error("CSV contains an unclosed quoted field.");
  if (row.length || cell || closed) addRow();
  return rows;
}

export function parseProducts(text: string): ProductInput[] {
  const [header, ...rows] = readCsv(text.replace(/^\uFEFF/, ""));
  if (!header || columns.join(",") !== header.join(","))
    throw new Error("Use the column headers from the CSV export.");
  if (!rows.length || rows.length > 200) throw new Error("Import between 1 and 200 products.");
  const skus = new Set<string>();
  const slugs = new Set<string>();
  return rows.map((row, index) => {
    const line = index + 2;
    if (row.length !== columns.length)
      throw new Error("Incorrect column count on row " + line + ".");
    const input = Object.fromEntries(
      columns.map((key, i) => [key, row[i].replace(/^'(?=[\s]*[=+\-@]|[\t\r\n])/, "")]),
    );
    let result;
    try {
      const boolean = (value: string) =>
        value === "true" ? true : value === "false" ? false : value;
      const number = (value: string) =>
        !value.trim() ? null : /^\d+(\.\d+)?$/.test(value.trim()) ? Number(value) : value;
      result = productSchema.safeParse({
        ...input,
        images: JSON.parse(input.images || "[]"),
        specifications: JSON.parse(input.specifications || "[]"),
        variants: JSON.parse(input.variants || "[]"),
        originalPrice: number(input.originalPrice),
        price: number(input.price),
        stock: number(input.stock),
        condition: input.condition || null,
        featured: boolean(input.featured),
        published: boolean(input.published),
        sample: boolean(input.sample),
      });
    } catch {
      throw new Error("Invalid JSON on row " + line + ".");
    }
    if (!result.success)
      throw new Error("Invalid " + result.error.issues[0].path.join(" ") + " on row " + line + ".");
    const item = result.data;
    if (skus.has(item.sku) || slugs.has(item.slug))
      throw new Error("Duplicate SKU or slug on row " + line + ".");
    skus.add(item.sku);
    slugs.add(item.slug);
    return item;
  });
}

export function exportProducts(products: ProductInput[]) {
  const encode = (value: unknown) => {
    let text = Array.isArray(value) ? JSON.stringify(value) : String(value ?? "");
    if (/^\s*[=+\-@]|^[\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  };
  return (
    [
      columns.join(","),
      ...products.map((product) => columns.map((key) => encode(product[key])).join(",")),
    ].join("\r\n") + "\r\n"
  );
}
