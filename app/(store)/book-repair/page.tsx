import { submitRequest } from "@/app/actions";
import { queryValue, type Query } from "@/lib/catalogue";
import { activeServices, settings, taxonomies } from "@/lib/db";
import { ActionForm } from "@/lib/form-ui";
import { RequestFields } from "@/lib/request-fields";
import { Intro, meta, StoreContact } from "@/lib/store-ui";
export const metadata = meta(
  "Book a repair",
  "Request a phone or laptop repair at TECH 07, Gaur City Center.",
  "/book-repair",
);
export default async function Booking({ searchParams }: { searchParams: Promise<Query> }) {
  const [services, terms, config, query] = await Promise.all([
    activeServices(),
    taxonomies(),
    settings(),
    searchParams,
  ]);
  const selected = queryValue(query, "service");
  return (
    <>
      <Intro
        title="Book a repair"
        description="Tell us what’s wrong with your device. The shop will contact you to discuss your request and confirm the next step."
      />
      <section className="wrap section contact-layout">
        <div className="form-panel">
          <ActionForm action={submitRequest.bind(null, "repair")} label="Send repair request" once>
            <RequestFields
              services={services}
              brands={terms.brands}
              selected={
                services.some((service) => service.slug === selected) ? selected : undefined
              }
            />
          </ActionForm>
        </div>
        <aside>
          <h2>Prefer to call?</h2>
          <StoreContact config={config} />
        </aside>
      </section>
    </>
  );
}
