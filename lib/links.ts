export function digits(text: string) {
  const number = text.replace(/\D/g, "");
  return number.length === 10 && !text.trim().startsWith("+") ? "91" + number : number;
}
export const call = (number: string) => "tel:+" + digits(number);
export const whatsapp = (number: string, message: string) =>
  "https://wa.me/" + digits(number) + "?text=" + encodeURIComponent(message);
export const enquiryMessage =
  "Hello TECH 07, I would like to enquire about your products or repair services.";
export const directions = (address: string) =>
  "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(address);
export function siteUrl() {
  return new URL(
    process.env.SITE_URL ||
      (process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : "http://localhost:3000"),
  );
}
export function priceLabel(price: number | null) {
  return price === null
    ? "Contact for Price"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }).format(price);
}
