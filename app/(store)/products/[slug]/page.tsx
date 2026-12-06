import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { findProduct, relatedProducts } from "@/lib/catalogue";
import { settings } from "@/lib/db";
import { priceLabel, siteUrl, whatsapp } from "@/lib/links";
import { JsonLd, meta, ProductCard, ProductVisual } from "@/lib/store-ui";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const product = await findProduct((await params).slug);
  return product
    ? meta(
        product.name,
        product.description.slice(0, 160),
        "/products/" + product.slug,
        product.images,
      )
    : {};
}
export default async function ProductPage({ params }: Props) {
  const [product, config] = await Promise.all([findProduct((await params).slug), settings()]);
  if (!product) notFound();
  const related = await relatedProducts(product);
  const url = new URL("/products/" + product.slug, siteUrl()).href;
  const chat = whatsapp(
    config.whatsapp,
    "Hello " + config.name + ", I would like to enquire about " + product.name + ". " + url,
  );
  const offers =
    product.price !== null && product.availability !== "Check Availability"
      ? {
          "@type": "Offer",
          url,
          price: product.price,
          priceCurrency: "INR",
          availability:
            "https://schema.org/" +
            (product.availability === "In Stock" ? "InStock" : "OutOfStock"),
        }
      : undefined;
  return (
    <section className="wrap section">
      {!product.sample && (
        <JsonLd
          value={{
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            sku: product.sku,
            description: product.description,
            image: product.images,
            brand: { "@type": "Brand", name: product.brand },
            ...(offers && { offers }),
          }}
        />
      )}
      <Link className="text-link back" href="/products">
        <ArrowLeft size={17} /> Back to products
      </Link>
      <div className="product-detail">
        <div>
          <ProductVisual product={product} source={product.images[0]} detail />
          {product.images.length > 1 && (
            <div className="image-gallery">
              {product.images.slice(1).map((source, index) => (
                <a
                  key={source + index}
                  href={source}
                  aria-label={"Open additional image " + (index + 1)}
                >
                  <ProductVisual product={product} source={source} />
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="eyebrow">
            {product.brand} · {product.category}
          </p>
          <h1>{product.name}</h1>
          {product.sample && (
            <p className="notice">
              Demonstration listing. Ask the shop to confirm inventory and pricing.
            </p>
          )}
          <p className="price">
            {priceLabel(product.price)}{" "}
            {product.price !== null &&
              product.originalPrice !== null &&
              product.originalPrice > product.price && (
                <del>{priceLabel(product.originalPrice)}</del>
              )}
          </p>
          <p>
            <strong>{product.availability}</strong>
            {product.condition && " · " + product.condition}
          </p>
          <p className="prose">{product.description}</p>
          <p className="muted">SKU {product.sku}</p>
          <a className="button" href={chat}>
            <MessageCircle size={19} /> Enquire on WhatsApp
          </a>
          {product.variants.length > 0 && (
            <>
              <h2>Configurations</h2>
              <ul>
                {product.variants.map((variant, i) => (
                  <li key={i}>
                    {[
                      variant.ram && variant.ram + " RAM",
                      variant.storage && variant.storage + " storage",
                      variant.colour,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </li>
                ))}
              </ul>
            </>
          )}
          {product.specifications.length > 0 && (
            <>
              <h2>Specifications</h2>
              <dl className="specs">
                {product.specifications.map(({ label, value }, i) => (
                  <div key={i}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <section className="section related">
          <h2>Related products</h2>
          <div className="product-grid">
            {related.map((row) => (
              <ProductCard key={row.slug} product={row} />
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
