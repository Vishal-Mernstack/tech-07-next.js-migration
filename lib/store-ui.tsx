import Image from "next/image";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  BatteryCharging,
  Camera,
  Cpu,
  Droplets,
  Laptop,
  MapPin,
  Menu,
  MessageCircle,
  Mic,
  Phone,
  Plug,
  Smartphone,
  Terminal,
} from "lucide-react";
import type { Metadata } from "next";
import type { Product, Service, settings } from "./db";
import { call, directions, enquiryMessage, priceLabel, siteUrl, whatsapp } from "./links";
const nav = [
  ["Products", "/products"],
  ["Services", "/services"],
  ["About", "/about"],
  ["Contact", "/contact"],
];
type Config = Awaited<ReturnType<typeof settings>>;
export function Brand({ config }: { config: Pick<Config, "name" | "logo"> }) {
  return (
    <Link href="/" aria-label={config.name + " home"} className="wordmark">
      {config.logo ? (
        <Image src={config.logo} alt={config.name} width={150} height={55} className="logo" />
      ) : (
        <>
          <span className="brand-symbol" aria-hidden="true">
            <ArrowDownRight size={21} strokeWidth={3} />
          </span>
          <span>{config.name}</span>
        </>
      )}
    </Link>
  );
}
export function StoreFrame({ config, children }: { config: Config; children: React.ReactNode }) {
  const chat = whatsapp(config.whatsapp, enquiryMessage);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      {config.promo && (
        <div className="announcement">
          <MapPin size={13} /> {config.promo}
        </div>
      )}
      <header className="site-header">
        <div className="wrap nav">
          <Brand config={config} />
          <nav className="desktop-nav" aria-label="Main navigation">
            {nav.map(([label, href]) => (
              <Link href={href} key={href}>
                {label}
              </Link>
            ))}
          </nav>
          <Link className="button small nav-book" href="/book-repair">
            Book a Repair <ArrowRight size={16} />
          </Link>
          <details className="mobile-nav">
            <summary aria-label="Open navigation">
              <Menu />
            </summary>
            <nav aria-label="Mobile navigation">
              {nav.map(([label, href]) => (
                <a href={href} key={href}>
                  {label}
                </a>
              ))}
              <a href="/book-repair">Book a Repair</a>
            </nav>
          </details>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-columns">
            <div>
              <Brand config={config} />
              <p>{config.footer}</p>
            </div>
            <nav aria-label="Footer navigation">
              {nav.map(([label, href]) => (
                <Link href={href} key={href}>
                  {label}
                </Link>
              ))}
            </nav>
            <div className="footer-contact">
              <a href={directions(config.address)}>{config.address}</a>
              <a href={call(config.phone)}>{config.phone}</a>
              <a href={call(config.secondaryPhone)}>{config.secondaryPhone}</a>
              {config.hours && <span>{config.hours}</span>}
              {config.instagram && <a href={config.instagram}>Instagram</a>}
              {config.facebook && <a href={config.facebook}>Facebook</a>}
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {config.name}
            </span>
            <Link href="/privacy-policy">Privacy policy</Link>
            <Link href="/terms">Terms</Link>
          </div>
        </div>
      </footer>
      <div className="floating">
        <a className="float-call" aria-label={"Call " + config.name} href={call(config.phone)}>
          <Phone size={20} />
        </a>
        <a
          className="float-chat"
          aria-label={"Chat with " + config.name + " on WhatsApp"}
          href={chat}
        >
          <MessageCircle size={23} /> <span>WhatsApp</span>
        </a>
      </div>
    </>
  );
}
export function Intro({ title, description }: { title: string; description?: string }) {
  return (
    <section className="page-intro">
      <div className="wrap">
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
    </section>
  );
}
const icons = {
  screen: Smartphone,
  battery: BatteryCharging,
  charging: Plug,
  camera: Camera,
  audio: Mic,
  software: Terminal,
  water: Droplets,
  board: Cpu,
  laptop: Laptop,
};
export function ServiceCard({ service }: { service: Service }) {
  const Icon = icons[service.icon];
  return (
    <article className="service-card">
      {service.image ? (
        <Image
          className="service-thumb"
          src={service.image}
          alt={service.title}
          width={450}
          height={240}
        />
      ) : (
        <span className="tile-icon">
          <Icon size={23} />
        </span>
      )}
      <h3>
        <Link href={"/services/" + service.slug}>{service.title}</Link>
      </h3>
      <p>{service.description}</p>
      <Link className="text-link" href={"/book-repair?service=" + encodeURIComponent(service.slug)}>
        Book Repair <ArrowRight size={16} />
      </Link>
    </article>
  );
}
export function ProductVisual({
  product,
  source,
  detail = false,
}: {
  product: Product;
  source?: string;
  detail?: boolean;
}) {
  return (
    <div className="product-visual">
      {source ? (
        <Image
          src={source}
          alt={product.name}
          fill
          sizes={
            detail
              ? "(max-width: 760px) 100vw, 48vw"
              : "(max-width: 620px) 50vw, (max-width: 960px) 33vw, 25vw"
          }
        />
      ) : (
        <div className="product-placeholder">
          <Smartphone size={detail ? 72 : 47} strokeWidth={1.1} />
          <span>Photo unavailable</span>
        </div>
      )}
    </div>
  );
}
export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <Link href={"/products/" + product.slug} aria-label={product.name}>
        <ProductVisual product={product} source={product.images[0]} />
      </Link>
      <div className="product-card-body">
        <div className="product-brand">
          <span>{product.brand}</span>
          {product.sample && <span className="sample">Demo listing</span>}
        </div>
        <h3>
          <Link href={"/products/" + product.slug}>{product.name}</Link>
        </h3>
        <strong>{priceLabel(product.price)}</strong>
        <small>{product.availability}</small>
      </div>
    </article>
  );
}
export function StoreContact({ config }: { config: Config }) {
  return (
    <div className="contact-stack">
      <p>
        <MapPin size={19} /> {config.address}
      </p>
      {config.hours && <p>{config.hours}</p>}
      <a href={call(config.phone)}>
        <Phone size={17} /> {config.phone}
      </a>
      <a href={call(config.secondaryPhone)}>
        <Phone size={17} /> {config.secondaryPhone}
      </a>
      <a className="text-link" href={directions(config.address)}>
        Get directions <ArrowRight size={16} />
      </a>
      <a className="text-link" href={whatsapp(config.whatsapp, enquiryMessage)}>
        Message us on WhatsApp <ArrowRight size={16} />
      </a>
    </div>
  );
}
export function meta(
  title: string,
  description: string,
  path: string,
  images?: string[],
): Metadata {
  const url = new URL(path, siteUrl());
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", ...(images?.length ? { images } : {}) },
  };
}
export function JsonLd({ value }: { value: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(value).replace(/</g, "\\u003c") }}
    />
  );
}
