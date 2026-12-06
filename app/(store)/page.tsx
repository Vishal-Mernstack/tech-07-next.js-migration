import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, MapPin, MessageSquareText, Wrench } from "lucide-react";
import { activeServices, settings, taxonomies } from "@/lib/db";
import { featuredProducts } from "@/lib/catalogue";
import { JsonLd, meta, ProductCard, ServiceCard, StoreContact } from "@/lib/store-ui";
import { siteUrl } from "@/lib/links";
export async function generateMetadata() {
  const config = await settings();
  return {
    ...meta(config.seoTitle, config.seoDescription, "/", ["/repair-workbench.webp"]),
    title: { absolute: config.seoTitle },
  };
}
const faqs = [
  [
    "What devices can I bring in?",
    "We work with mobile phones and laptops. Tell us the make, model and problem when submitting a request so we can discuss the next step.",
  ],
  [
    "How much does a repair cost?",
    "Pricing depends on the fault, your device and any parts needed. We can discuss an estimate after assessing the device.",
  ],
  [
    "How long will my repair take?",
    "Timing depends on the device, fault and parts availability. Ask the shop for an estimate after inspection.",
  ],
  [
    "Can I visit without submitting a repair request?",
    "You can visit the shop at LG-231, Gaur City Center. Call ahead to confirm opening hours.",
  ],
  [
    "Are the products listed in stock?",
    "Items marked Demo listing are sample catalogue entries. Contact the shop to confirm stock, configuration and pricing.",
  ],
];
export default async function Home() {
  const [config, services, products, terms] = await Promise.all([
    settings(),
    activeServices(),
    featuredProducts(),
    taxonomies(),
  ]);
  return (
    <>
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          name: config.name,
          url: siteUrl().href,
          telephone: config.phone,
          address: {
            "@type": "PostalAddress",
            streetAddress: config.address,
            addressCountry: "IN",
          },
          ...(config.logo ? { logo: config.logo } : {}),
        }}
      />
      <section className="hero">
        <div className="hero-inner wrap">
          <div className="hero-copy">
            <p className="eyebrow">
              <MapPin size={16} /> Gaur City Center
            </p>
            <h1>{config.headline}</h1>
            <p className="hero-description">{config.intro}</p>
            <div className="button-row">
              <Link href="/book-repair" className="button">
                Book a Repair <ArrowRight size={18} />
              </Link>
              <Link href="/products" className="button outline light">
                Explore Products
              </Link>
            </div>
          </div>
          <div className="hero-image">
            <Image
              src="/repair-workbench.webp"
              alt="A technician working on an open smartphone at a repair bench"
              fill
              preload
              sizes="(max-width: 760px) 100vw, 55vw"
            />
          </div>
        </div>
      </section>
      <section className="brand-band">
        <div className="wrap">
          <h2>Brands we support</h2>
          <div className="brand-list">
            {terms.brands.map((brand) => (
              <Link href={"/products?brand=" + encodeURIComponent(brand)} key={brand}>
                {brand}
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="section wrap">
        <div className="section-head">
          <div>
            <h2>Repair services</h2>
            <p>Find help for a damaged device or a fault you can’t pin down.</p>
          </div>
          <Link className="text-link" href="/services">
            All services <ArrowRight size={18} />
          </Link>
        </div>
        {services.length ? (
          <div className="service-grid">
            {services.slice(0, 6).map((service) => (
              <ServiceCard key={service.slug} service={service} />
            ))}
          </div>
        ) : (
          <p>Call the shop to discuss a repair.</p>
        )}
      </section>
      <section className="section tint">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>Featured products</h2>
              <p>Ask us to confirm live stock and pricing for the model you need.</p>
            </div>
            <Link className="text-link" href="/products">
              Browse catalogue <ArrowRight size={18} />
            </Link>
          </div>
          {products.length ? (
            <div className="product-grid">
              {products.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          ) : (
            <p>Contact the shop for current product availability.</p>
          )}
        </div>
      </section>
      <section className="section wrap split">
        <div>
          <h2>Why choose {config.name}?</h2>
          <p>
            Get help with phones, laptops and accessories in one visit. Talk through your device’s
            problem with a local shop before deciding how to proceed.
          </p>
        </div>
        <div className="value-list">
          <div>
            <MapPin />
            <span>
              <strong>A local shop you can visit</strong>
              <br />
              Find us inside Gaur City Center.
            </span>
          </div>
          <div>
            <Wrench />
            <span>
              <strong>Repair options for common faults</strong>
              <br />
              Get help with screens, batteries, software and hardware.
            </span>
          </div>
          <div>
            <MessageSquareText />
            <span>
              <strong>Ask before you decide</strong>
              <br />
              Contact the shop to discuss pricing, parts and next steps.
            </span>
          </div>
        </div>
      </section>
      <section className="section tint">
        <div className="wrap">
          <div className="section-head">
            <h2>How our repair process works</h2>
          </div>
          <ol className="process">
            <li>
              <MessageSquareText />
              <h3>Tell us about the fault</h3>
              <p>Request a repair online or contact the shop with your device details.</p>
            </li>
            <li>
              <ClipboardCheck />
              <h3>Bring it in for inspection</h3>
              <p>We’ll assess the device and discuss repair options and estimated charges.</p>
            </li>
            <li>
              <Wrench />
              <h3>Approve the repair</h3>
              <p>
                Once you approve the work, the shop will keep you informed about your repair and
                pickup.
              </p>
            </li>
          </ol>
        </div>
      </section>
      <section className="section wrap narrow">
        <h2>Frequently asked questions</h2>
        <div className="faq">
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="section visit">
        <div className="wrap split">
          <div>
            <h2>Visit our store</h2>
            <p>Bring your device in for an assessment or ask us about a product.</p>
            <Link className="button dark" href="/contact">
              Contact the shop <ArrowRight size={17} />
            </Link>
          </div>
          <StoreContact config={config} />
        </div>
      </section>
    </>
  );
}
