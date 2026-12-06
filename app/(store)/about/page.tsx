import Link from "next/link";
import { settings } from "@/lib/db";
import { Intro, meta, StoreContact } from "@/lib/store-ui";
export const metadata = meta(
  "About TECH 07",
  "Meet TECH 07, Sonu Negi’s electronics and repair shop at Gaur City Center.",
  "/about",
);
export default async function About() {
  const config = await settings();
  return (
    <>
      <Intro title={"About " + config.name} description={config.footer} />
      <section className="wrap section split">
        <div>
          <h2>Your local electronics and repair shop</h2>
          <p>
            {config.name} is owned by Sonu Negi. Visit us at Gaur City Center for mobile and laptop
            repairs, help with software or hardware issues, and mobile and laptop accessories.
          </p>
          <p>
            Share your device model and the issue you’re seeing. We can help you work out what to
            bring in and discuss repair options after an assessment.
          </p>
          <Link className="button" href="/services">
            View repair services
          </Link>
        </div>
        <StoreContact config={config} />
      </section>
    </>
  );
}
