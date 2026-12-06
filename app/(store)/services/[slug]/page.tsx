import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { activeServices } from "@/lib/db";
import { priceLabel } from "@/lib/links";
import { Intro, meta } from "@/lib/store-ui";
type Props = { params: Promise<{ slug: string }> };
async function lookup(params: Props["params"]) {
  const { slug } = await params;
  return (await activeServices()).find((service) => service.slug === slug);
}
export async function generateMetadata({ params }: Props) {
  const service = await lookup(params);
  return service
    ? meta(
        service.title,
        service.description.slice(0, 160),
        "/services/" + service.slug,
        service.image ? [service.image] : [],
      )
    : {};
}
export default async function Page({ params }: Props) {
  const service = await lookup(params);
  if (!service) notFound();
  return (
    <>
      <Intro title={service.title} description={service.description} />
      <section className="wrap section narrow">
        {service.image && (
          <Image
            className="service-detail-image"
            src={service.image}
            alt={service.title}
            width={900}
            height={500}
          />
        )}
        <h2>Supported devices</h2>
        <p>{service.devices.join(" · ")}</p>
        <p>
          {service.startingPrice !== null
            ? "Starting from " + priceLabel(service.startingPrice)
            : "Contact us for a repair estimate."}
        </p>
        {service.turnaround && <p>Estimated completion time: {service.turnaround}</p>}
        <div className="button-row">
          <Link className="button" href={"/book-repair?service=" + service.slug}>
            Book Repair <ArrowRight size={17} />
          </Link>
          <Link href="/services" className="text-link">
            All services
          </Link>
        </div>
      </section>
    </>
  );
}
