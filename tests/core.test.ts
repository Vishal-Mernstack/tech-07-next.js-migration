import assert from "node:assert/strict";
import { test } from "node:test";
import { seedProducts, seedServices } from "../lib/content.ts";
import { productSchema, repairSchema, serviceSchema } from "../lib/validation.ts";
import { exportProducts, parseProducts } from "../lib/csv.ts";
import { passwordHash, verifyPassword } from "../lib/password.ts";
import { call, whatsapp } from "../lib/links.ts";

test("seeds produce 20 unique, editable samples and 10 services without invented prices or timing", () => {
  assert.equal(seedProducts.length, 20);
  assert.equal(new Set(seedProducts.map((row) => row.sku)).size, 20);
  assert.equal(new Set(seedProducts.map((row) => row.slug)).size, 20);
  assert.ok(
    seedProducts.every(
      (row) =>
        row.sample &&
        row.price === null &&
        row.stock === null &&
        row.availability === "Check Availability" &&
        productSchema.safeParse(row).success,
    ),
  );
  assert.equal(seedServices.length, 10);
  assert.ok(
    seedServices.every(
      (row) =>
        row.turnaround === "" && row.startingPrice === null && serviceSchema.safeParse(row).success,
    ),
  );
});
test("CSV handles embedded commas, quotes, multiline values and formula-prefixed text", () => {
  const product = productSchema.parse({
    ...seedProducts[0],
    description: '=example, "quoted"\nsecond line',
    price: 12.5,
    variants: [{ ram: "4 GB", storage: "128 GB", colour: "Black" }],
  });
  const csv = exportProducts([product]);
  assert.match(csv, /"'=example/);
  assert.deepEqual(parseProducts(csv), [product]);
  assert.throws(() => parseProducts(exportProducts([product, product])), /duplicate/i);
  assert.throws(() => parseProducts(csv + '"broken'), /unclosed/i);
});
test("repair consent and email contact are validated", () => {
  const data = {
    name: "Test Customer",
    phone: "+91 8000000011",
    email: "",
    message: "The device is not charging.",
    consent: true,
    device: "Mobile phone",
    brand: "Apple",
    model: "iPhone",
    date: "2027-02-01",
    contactMethod: "WhatsApp",
    service: "",
  };
  assert.equal(repairSchema.safeParse(data).success, true);
  assert.equal(repairSchema.safeParse({ ...data, consent: false }).success, false);
  assert.equal(repairSchema.safeParse({ ...data, contactMethod: "Email" }).success, false);
});
test("password hashes use salts and verification rejects incorrect credentials", async () => {
  const value = "unique test password";
  const hash = await passwordHash(value);
  assert.notEqual(hash, await passwordHash(value));
  assert.equal(await verifyPassword(value, hash), true);
  assert.equal(await verifyPassword(value + "!", hash), false);
});
test("links encode the product name and canonical page URL without mixing query parameters", () => {
  const message = "Apple iPhone 13 https://example.com/products/apple-iphone-13";
  assert.equal(call("+91 9289549550"), "tel:+919289549550");
  assert.equal(call("9289549550"), "tel:+919289549550");
  const url = new URL(whatsapp("+91 9289549550", message));
  assert.equal(url.pathname, "/919289549550");
  assert.equal(url.searchParams.get("text"), message);
});
