import Link from "next/link";
import { settings } from "@/lib/db";
import { Intro, meta } from "@/lib/store-ui";
export const metadata = meta(
  "Privacy policy",
  "How TECH 07 uses information submitted through enquiries and repair requests.",
  "/privacy-policy",
);
export default async function Privacy() {
  const config = await settings();
  return (
    <>
      <Intro title="Privacy policy" />
      <article className="wrap narrow section prose">
        <h2>Information you share</h2>
        <p>
          When you submit an enquiry or request a repair, {config.name} receives the contact details
          and message you provide. A repair request may also include your device details, preferred
          date and an optional device photo.
        </p>
        <h2>How we use it</h2>
        <p>
          We use the information to respond, arrange and track a repair, and maintain records of
          your request. The site also uses short-lived rate-limit records to limit abuse and a
          session cookie for administrator sign-in.
        </p>
        <h2>Service providers</h2>
        <p>
          Hosting and database providers process website data. ImageKit stores submitted device
          photos with restricted access. External services such as WhatsApp and Google Maps apply
          their own privacy terms when you use their links.
        </p>
        <h2>Questions and requests</h2>
        <p>
          Contact the shop to request a copy, correction or deletion of your information. We may
          keep records where needed for an ongoing repair, recordkeeping obligations or a dispute.
        </p>
        <Link className="text-link" href="/contact">
          Contact the shop
        </Link>
      </article>
    </>
  );
}
