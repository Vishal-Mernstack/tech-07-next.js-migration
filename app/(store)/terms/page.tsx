import Link from "next/link";
import { Intro, meta } from "@/lib/store-ui";
export const metadata = meta(
  "Terms",
  "Terms for the TECH 07 online catalogue, enquiries and repair requests.",
  "/terms",
);
export default function Terms() {
  return (
    <>
      <Intro title="Website terms" />
      <article className="wrap narrow section prose">
        <h2>Catalogue and pricing</h2>
        <p>
          Demonstration listings show sample models. Confirm current prices, stock, condition and
          configurations with the shop before making a purchase.
        </p>
        <h2>Repair requests</h2>
        <p>
          An online request asks the shop to contact you. The shop will confirm any appointment,
          inspection arrangements, estimated charges and expected timing directly with you. The
          repair work and charges are subject to your approval.
        </p>
        <h2>Device information</h2>
        <p>
          Only submit devices you own or are authorised to bring in. Back up important data where
          possible and contact the shop before sending sensitive information or account credentials.
        </p>
        <h2>Contact</h2>
        <p>
          For questions about a purchase or repair, contact the shop using the details on this
          website.
        </p>
        <Link className="text-link" href="/contact">
          Contact the shop
        </Link>
      </article>
    </>
  );
}
