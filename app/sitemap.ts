import type { MetadataRoute } from "next";
import { activeServices, collection, hasDatabase, previewProducts, publicProducts } from "@/lib/db";
import { siteUrl } from "@/lib/links";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, products] = await Promise.all([
    activeServices(),
    hasDatabase()
      ? collection("products").then((rows) =>
          rows.find(publicProducts, { projection: { slug: 1, updatedAt: 1 } }).toArray(),
        )
      : previewProducts(),
  ]);
  const url = (path: string) => new URL(path, siteUrl()).href;
  return [
    ...[
      "/",
      "/products",
      "/services",
      "/book-repair",
      "/about",
      "/contact",
      "/privacy-policy",
      "/terms",
    ].map((path) => ({ url: url(path) })),
    ...products.map((product) => ({
      url: url("/products/" + product.slug),
      lastModified: product.updatedAt,
    })),
    ...services.map((service) => ({
      url: url("/services/" + service.slug),
      lastModified: service.updatedAt,
    })),
  ];
}
