import { submitRequest } from "@/app/actions";
import { settings } from "@/lib/db";
import { ActionForm } from "@/lib/form-ui";
import { RequestFields } from "@/lib/request-fields";
import { Intro, meta, StoreContact } from "@/lib/store-ui";
export const metadata = meta(
  "Contact the shop",
  "Call, message or visit TECH 07 at LG-231, Gaur City Center, India.",
  "/contact",
);
export default async function Contact() {
  const config = await settings();
  return (
    <>
      <Intro
        title="Contact the shop"
        description="Ask about a repair, product or accessory, or get directions to the store."
      />
      <div className="wrap section contact-layout">
        <section className="form-panel">
          <h2>Send an enquiry</h2>
          <ActionForm action={submitRequest.bind(null, "enquiry")} label="Send enquiry" once>
            <RequestFields />
          </ActionForm>
        </section>
        <aside>
          <h2>Visit {config.name}</h2>
          <StoreContact config={config} />
        </aside>
      </div>
    </>
  );
}
