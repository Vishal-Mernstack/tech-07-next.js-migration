import Link from "next/link";
import { contactMethods, deviceTypes } from "./content";
export function RequestFields({
  services,
  brands,
  selected,
}: {
  services?: { slug: string; title: string }[];
  brands?: string[];
  selected?: string;
}) {
  const repair = Boolean(services);
  return (
    <>
      <label>
        Full name
        <input name="name" autoComplete="name" required maxLength={100} />
      </label>
      <label>
        Mobile number
        <input name="phone" type="tel" autoComplete="tel" required maxLength={22} />
      </label>
      <label>
        Email address (optional)
        <input name="email" type="email" autoComplete="email" maxLength={254} />
      </label>
      {repair && (
        <>
          <label>
            Preferred contact method
            <select name="contactMethod">
              {contactMethods.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Device type
            <select name="device" required>
              <option value="">Choose a device</option>
              {deviceTypes.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Brand
            <input name="brand" list="repair-brands" required maxLength={100} />
            <datalist id="repair-brands">
              {brands?.map((value) => (
                <option value={value} key={value} />
              ))}
            </datalist>
          </label>
          <label>
            Model
            <input name="model" required maxLength={100} />
          </label>
          <label>
            Service (optional)
            <select name="service" defaultValue={selected || ""}>
              <option value="">Help me choose</option>
              {services?.map((service) => (
                <option key={service.slug} value={service.slug}>
                  {service.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Preferred date
            <input name="date" type="date" required />
          </label>
          <label>
            Device image (optional)
            <input name="image" type="file" accept="image/jpeg,image/png,image/webp" />
            <small>JPEG, PNG or WebP up to 3.5 MB.</small>
          </label>
        </>
      )}
      <label className="full">
        {repair ? "Problem description" : "Your enquiry"}
        <textarea name="message" required maxLength={2500} rows={5} />
      </label>
      <label className="check full">
        <input type="checkbox" name="consent" required />
        <span>
          I agree to be contacted about this request. Read our{" "}
          <Link href="/privacy-policy">privacy policy</Link>.
        </span>
      </label>
    </>
  );
}
