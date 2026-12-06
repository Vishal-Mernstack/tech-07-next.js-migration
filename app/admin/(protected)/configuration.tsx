import Image from "next/image";
import type { WithId } from "mongodb";
import { collection, settings, type Service } from "@/lib/db";
import { deviceTypes } from "@/lib/content";
import { ActionForm } from "@/lib/form-ui";
import { addMedia, saveService, saveSettings, saveTaxonomy } from "../actions";

export async function Taxonomy({ kind }: { kind: "brands" | "categories" }) {
  const rows = await (await collection(kind)).find().sort({ name: 1 }).toArray();
  const brand = kind === "brands";
  return (
    <>
      <h1>{brand ? "Brands" : "Categories"}</h1>
      <section className="admin-panel">
        <h2>{brand ? "Add a brand" : "Add a category"}</h2>
        <ActionForm
          action={saveTaxonomy.bind(null, kind)}
          label={brand ? "Add brand" : "Add category"}
        >
          <label>
            Name
            <input name="name" maxLength={100} required />
          </label>
        </ActionForm>
      </section>
      {rows.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Added</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name}>
                  <th scope="row">{row.name}</th>
                  <td>{row.createdAt.toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
const icons = [
  "screen",
  "battery",
  "charging",
  "camera",
  "audio",
  "software",
  "water",
  "board",
  "laptop",
];
function MediaSelect({
  choices,
  name,
  label,
  value,
}: {
  choices: { url: string; name: string }[];
  name: string;
  label: string;
  value?: string;
}) {
  return (
    <label>
      {label}
      <select name={name} defaultValue={value || ""}>
        <option value="">None</option>
        {value && !choices.some((choice) => choice.url === value) && (
          <option value={value}>{value.split("/").pop()}</option>
        )}
        {choices.map((media) => (
          <option key={media.url} value={media.url}>
            {media.name}
          </option>
        ))}
      </select>
    </label>
  );
}
function ServiceForm({
  service,
  media,
}: {
  service?: WithId<Service>;
  media: { url: string; name: string }[];
}) {
  return (
    <ActionForm
      action={saveService.bind(null, service?._id.toHexString() || "")}
      label={service ? "Save service" : "Add service"}
    >
      <label>
        Title
        <input name="title" required maxLength={130} defaultValue={service?.title} />
      </label>
      <label>
        Slug
        <input
          name="slug"
          maxLength={100}
          defaultValue={service?.slug}
          placeholder="Generated if blank"
        />
      </label>
      <label>
        Icon
        <select name="icon" defaultValue={service?.icon}>
          {icons.map((icon) => (
            <option key={icon}>{icon}</option>
          ))}
        </select>
      </label>
      <MediaSelect name="image" label="Service image" choices={media} value={service?.image} />
      <label>
        Starting price (₹)
        <input
          type="number"
          name="startingPrice"
          min="0"
          step=".01"
          defaultValue={service?.startingPrice ?? ""}
        />
      </label>
      <label>
        Estimated completion time
        <input name="turnaround" defaultValue={service?.turnaround} maxLength={100} />
      </label>
      <label>
        Display order
        <input type="number" name="order" min="0" max="1000" defaultValue={service?.order ?? 0} />
      </label>
      <label className="check">
        <input name="active" type="checkbox" defaultChecked={service?.active ?? false} /> Active
      </label>
      <fieldset className="full">
        <legend>Supported devices</legend>
        {deviceTypes.map((device) => (
          <label className="check" key={device}>
            <input
              name="devices"
              type="checkbox"
              value={device}
              defaultChecked={service?.devices.includes(device)}
            />{" "}
            {device}
          </label>
        ))}
      </fieldset>
      <label className="full">
        Description
        <textarea
          name="description"
          required
          rows={4}
          maxLength={5000}
          defaultValue={service?.description}
        />
      </label>
    </ActionForm>
  );
}
const mediaRows = () =>
  collection("media").then((rows) => rows.find().sort({ createdAt: -1 }).limit(200).toArray());
export async function Services() {
  const [rows, media] = await Promise.all([
    collection("services").then((rows) => rows.find().sort({ order: 1, title: 1 }).toArray()),
    mediaRows(),
  ]);
  return (
    <>
      <h1>Services</h1>
      <details className="admin-panel request-card">
        <summary>Add a service</summary>
        <ServiceForm media={media} />
      </details>
      {rows.map((service) => (
        <details className="admin-panel request-card" key={service._id.toHexString()}>
          <summary>
            <strong>{service.title}</strong>
            <span className="status">{service.active ? "Active" : "Inactive"}</span>
          </summary>
          <ServiceForm service={service} media={media} />
        </details>
      ))}
    </>
  );
}
export async function Media() {
  const rows = await mediaRows();
  return (
    <>
      <h1>Media library</h1>
      <section className="admin-panel">
        <h2>Upload public images</h2>
        <p>
          Use these images for products, services and the store logo. Device photos submitted with
          repairs appear only in their repair requests.
        </p>
        <ActionForm action={addMedia} label="Upload images">
          <label>
            Select images
            <input
              name="uploads"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              required
            />
            <small>JPEG, PNG or WebP. Keep each batch under 3.5 MB total.</small>
          </label>
        </ActionForm>
      </section>
      {rows.length ? (
        <div className="media-grid">
          {rows.map((row) => (
            <article className="admin-panel media-tile" key={row.fileId}>
              <Image src={row.url} alt={row.name} width={200} height={160} />
              <a className="text-link" href={row.url}>
                {row.name}
              </a>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty">No public images uploaded.</p>
      )}
    </>
  );
}
export async function Settings() {
  const [values, media] = await Promise.all([settings(), mediaRows()]);
  const fields = [
    ["name", "Shop name", 100],
    ["phone", "Primary phone", 22],
    ["secondaryPhone", "Secondary phone", 22],
    ["whatsapp", "WhatsApp number", 22],
    ["address", "Store address", 250],
    ["hours", "Opening hours", 250],
    ["headline", "Homepage headline", 120],
    ["intro", "Homepage introduction", 350],
    ["promo", "Promotional announcement", 160],
    ["footer", "Footer text", 300],
    ["instagram", "Instagram URL", 500],
    ["facebook", "Facebook URL", 500],
    ["seoTitle", "Homepage SEO title", 130],
    ["seoDescription", "Homepage SEO description", 300],
  ] as const;
  return (
    <>
      <h1>Website settings</h1>
      <section className="admin-panel">
        <ActionForm action={saveSettings} label="Save settings">
          <MediaSelect name="logo" label="Store logo" choices={media} value={values.logo} />
          {fields.map(([key, label, max]) => (
            <label key={key}>
              {label}
              <input name={key} maxLength={max} defaultValue={values[key]} />
            </label>
          ))}
        </ActionForm>
      </section>
    </>
  );
}
