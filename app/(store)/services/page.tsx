import { activeServices } from "@/lib/db";
import { Intro, meta, ServiceCard } from "@/lib/store-ui";
export const metadata = meta(
  "Repair services",
  "Book mobile and laptop repairs at TECH 07, including displays, batteries, charging ports and hardware diagnostics.",
  "/services",
);
export default async function Services() {
  const services = await activeServices();
  return (
    <>
      <Intro
        title="Repair services"
        description="Find a service for your phone or laptop, or request an assessment if you’re unsure what’s wrong."
      />
      <section className="wrap section">
        {services.length ? (
          <div className="service-grid">
            {services.map((service) => (
              <ServiceCard service={service} key={service.slug} />
            ))}
          </div>
        ) : (
          <p>Contact the shop to discuss a repair.</p>
        )}
      </section>
    </>
  );
}
