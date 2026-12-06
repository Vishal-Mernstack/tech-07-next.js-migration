import { catalogue, type Query } from "@/lib/catalogue";
import { taxonomies } from "@/lib/db";
import { CatalogueFilters, Pagination } from "@/lib/filters";
import { Intro, meta, ProductCard } from "@/lib/store-ui";
export const metadata = meta(
  "Electronics catalogue",
  "Browse phones by brand, condition and price. Contact TECH 07 at Gaur City Center for current stock and pricing.",
  "/products",
);
export default async function Products({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const [result, terms] = await Promise.all([catalogue(query), taxonomies()]);
  return (
    <>
      <Intro
        title="Electronics catalogue"
        description="Find a model and ask the shop about pricing, configurations or availability."
      />
      <section className="wrap section catalogue">
        <CatalogueFilters query={query} terms={terms} />
        <p>
          {result.total} {result.total === 1 ? "product" : "products"}
        </p>
        {result.products.length ? (
          <div className="product-grid">
            {result.products.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        ) : (
          <p className="empty">No products match these filters.</p>
        )}
        <Pagination path="/products" query={query} page={result.page} pages={result.pages} />
      </section>
    </>
  );
}
