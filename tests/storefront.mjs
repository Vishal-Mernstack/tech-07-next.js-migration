import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { chromium } from "playwright";

const baseURL = process.env.QA_BASE_URL || "http://localhost:3217";
const email = process.env.QA_ADMIN_EMAIL;
const password = process.env.QA_ADMIN_PASSWORD;
assert.ok(
  email && password && password.length >= 15,
  "Set QA_ADMIN_EMAIL and QA_ADMIN_PASSWORD (at least 15 characters) for the disposable test database.",
);
const browser = await chromium.launch();
const tag = Date.now();
const sku = "QA-" + tag;
const productSlug = "qa-test-" + tag;
const phone = "+91" + String(randomInt(8000000000, 8999999999));
const customer = "QA Customer " + tag;
const date = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
const privateNote = "QA private inspection " + tag;

try {
  const guest = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const page = await guest.newPage();
  const runtimeErrors = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  for (const path of [
    "/",
    "/products",
    "/products/apple-iphone-13",
    "/services",
    "/services/battery-replacement",
    "/book-repair",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
  ]) {
    const response = await page.goto(path);
    assert.equal(response.status(), 200, path);
    await page.locator("h1").waitFor();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      path + " overflows at 390px",
    );
  }
  await page.goto("/");
  await page.getByText("Your Devices. Expertly Repaired.").waitFor();
  await page.locator(".hero-image img").evaluate((node) => node.decode());
  await page.getByLabel("Open navigation").click();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Products" })
    .click();
  await page.waitForURL("**/products");
  await page.getByText("20 products", { exact: true }).waitFor();
  await page.getByRole("link", { name: "Next" }).click();
  await page.getByText("Page 2 of 2").waitFor();
  await page.getByLabel("Search products").fill("Galaxy S24");
  await page.getByRole("combobox", { name: "Brand", exact: true }).selectOption("Samsung");
  await page.getByRole("combobox", { name: "Category", exact: true }).selectOption("Smartphones");
  await page
    .getByRole("combobox", { name: "Availability", exact: true })
    .selectOption("Check Availability");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await page.getByText("1 product", { exact: true }).waitFor();
  await page.getByRole("link", { name: "Samsung Galaxy S24", exact: true }).first().click();
  const chat = new URL(
    await page.getByRole("link", { name: "Enquire on WhatsApp" }).getAttribute("href"),
  );
  assert.match(chat.searchParams.get("text"), /Samsung Galaxy S24.*\/products\/samsung-galaxy-s24/);
  await page.goto("/contact");
  assert.equal(
    await page
      .getByRole("link", { name: "+91 9289549550", exact: true })
      .first()
      .getAttribute("href"),
    "tel:+919289549550",
  );
  assert.equal(
    await page
      .getByRole("link", { name: "+91 9354203194", exact: true })
      .first()
      .getAttribute("href"),
    "tel:+919354203194",
  );
  assert.equal(
    new URL(
      await page.getByRole("link", { name: "Get directions" }).getAttribute("href"),
    ).searchParams.get("destination"),
    "LG-231, Gaur City Center, India",
  );
  await page.getByLabel("Full name").fill(customer);
  await page.getByLabel("Mobile number").fill(phone);
  await page.getByLabel("Your enquiry").fill("QA request for catalogue information.");
  await page.getByLabel(/I agree/).check();
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await page.getByRole("status").filter({ hasText: "Enquiry received" }).waitFor();

  await page.goto("/book-repair?service=battery-replacement");
  assert.equal(
    await page.getByRole("combobox", { name: "Service (optional)", exact: true }).inputValue(),
    "battery-replacement",
  );
  await page.getByLabel("Full name").fill(customer);
  await page.getByLabel("Mobile number").fill(phone);
  await page
    .getByRole("combobox", { name: "Device type", exact: true })
    .selectOption("Mobile phone");
  await page.getByLabel("Brand").fill("Apple");
  await page.getByLabel("Model").fill("QA phone");
  await page.getByLabel("Preferred date").fill(date);
  await page.getByLabel("Problem description").fill("QA battery issue for verification.");
  await page.getByLabel(/I agree/).check();
  await page.getByRole("button", { name: "Send repair request" }).click();
  const confirmation = page.getByRole("status").filter({ hasText: "Repair request received" });
  await confirmation.waitFor();
  assert.match(await confirmation.textContent(), /T07-[A-F0-9-]{36}/);

  for (const path of [
    "/admin",
    "/admin/products",
    "/admin/repairs",
    "/admin/enquiries",
    "/admin/activity",
  ]) {
    const response = await guest.request.get(path);
    assert.match(response.url(), /\/admin\/login$/);
    assert.doesNotMatch(await response.text(), new RegExp(customer));
    assert.match(response.headers()["x-robots-tag"], /noindex/);
  }
  assert.equal((await guest.request.get("/admin/products/export")).status(), 401);
  assert.equal(
    (await guest.request.get("/admin/repairs/000000000000000000000000/image")).status(),
    401,
  );
  assert.equal((await guest.request.get("/products/no-such-product")).status(), 404);
  assert.match(await (await guest.request.get("/robots.txt")).text(), /Disallow: \/admin/);
  assert.match(
    await (await guest.request.get("/sitemap.xml")).text(),
    /\/products\/apple-iphone-13/,
  );
  assert.doesNotMatch(await (await guest.request.get("/sitemap.xml")).text(), /\/admin/);

  const admin = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 } });
  const staff = await admin.newPage();
  await staff.goto("/admin/login");
  await staff.getByLabel("Email").fill(email);
  await staff.getByLabel("Password").fill(password + "invalid");
  await staff.getByRole("button", { name: "Sign in" }).click();
  await staff.getByRole("alert").filter({ hasText: "Invalid email or password" }).waitFor();
  await staff.getByLabel("Password").fill(password);
  await staff.getByRole("button", { name: "Sign in" }).click();
  await staff.getByRole("heading", { name: "Dashboard" }).waitFor();
  await staff.getByRole("heading", { name: "Products by brand" }).waitFor();
  await staff.getByRole("heading", { name: "Catalogue readiness" }).waitFor();
  await staff.getByRole("heading", { name: "Recent repairs" }).waitFor();
  await staff.getByRole("heading", { name: "Recent enquiries" }).waitFor();
  await staff
    .getByRole("region", { name: "Quick actions" })
    .getByRole("link", { name: /Add product/ })
    .click();
  await staff.getByRole("heading", { name: "New product" }).waitFor();
  await staff.goto("/admin");
  await staff.setViewportSize({ width: 390, height: 844 });
  await staff.getByRole("button", { name: "Toggle admin navigation" }).click();
  await staff
    .getByRole("navigation", { name: "Admin navigation" })
    .getByRole("link", { name: "Dashboard" })
    .click();
  assert.ok(await staff.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await staff.setViewportSize({ width: 1280, height: 900 });
  await staff.getByRole("button", { name: "Toggle sidebar" }).click();
  await staff.getByRole("button", { name: "Toggle sidebar" }).click();

  for (const [path, heading] of [
    ["products", "Products"],
    ["brands", "Brands"],
    ["categories", "Categories"],
    ["services", "Services"],
    ["repairs", "Repairs"],
    ["enquiries", "Enquiries"],
    ["media", "Media library"],
    ["settings", "Website settings"],
    ["activity", "Activity"],
    ["security", "Security"],
  ]) {
    await staff
      .getByRole("navigation", { name: "Admin navigation" })
      .getByRole("link", { name: new RegExp("^" + path + "$", "i") })
      .click();
    await staff.getByRole("heading", { name: heading, exact: true, level: 1 }).waitFor();
  }
  await staff.goto("/admin/products/new");
  await staff.getByLabel("Name", { exact: true }).fill("QA test phone");
  await staff.getByLabel("SKU", { exact: true }).fill(sku);
  await staff.getByLabel("Slug", { exact: true }).fill(productSlug);
  await staff.getByRole("combobox", { name: "Brand", exact: true }).selectOption("Apple");
  await staff.getByRole("combobox", { name: "Category", exact: true }).selectOption("Smartphones");
  await staff.getByLabel("Description", { exact: true }).fill("QA disposable item.");
  await staff.getByRole("button", { name: "Add variant" }).click();
  await staff.getByLabel("RAM", { exact: true }).fill("4 GB");
  await staff.getByLabel("Storage", { exact: true }).fill("128 GB");
  await staff.getByLabel("Selling price").fill("4999");
  await staff.getByLabel("Stock quantity").fill("2");
  await staff.getByRole("combobox", { name: "Availability", exact: true }).selectOption("In Stock");
  await staff.getByRole("button", { name: "Save product" }).click();
  await staff.waitForURL(/\/admin\/products\/[a-f0-9]+\/edit/);
  const editor = staff.url().split("?")[0];
  assert.equal((await guest.request.get("/products/" + productSlug)).status(), 404);
  await staff.getByLabel("Published", { exact: true }).check();
  await staff.getByRole("button", { name: "Save product" }).click();
  await staff.getByRole("status").filter({ hasText: "Product saved" }).waitFor();
  await page.goto("/products/" + productSlug);
  await page.getByRole("heading", { name: "QA test phone", exact: true }).waitFor();
  await page.getByText("4 GB RAM · 128 GB storage").waitFor();
  await page.goto("/products?brand=Apple&availability=In+Stock&min=4000&max=6000&sort=low");
  await page.getByRole("heading", { name: "QA test phone", exact: true }).waitFor();
  const csv = await admin.request.get("/admin/products/export");
  assert.equal(csv.status(), 200);
  assert.match(await csv.text(), new RegExp(sku));
  await staff.goto(editor);
  staff.once("dialog", (dialog) => dialog.accept());
  await staff.getByRole("button", { name: "Archive product" }).click();
  await staff.getByRole("heading", { name: "Restore this product" }).waitFor();
  assert.equal((await guest.request.get("/products/" + productSlug)).status(), 404);

  await staff.goto("/admin/repairs?q=" + encodeURIComponent(customer));
  await staff.locator("details").filter({ hasText: customer }).locator("summary").click();
  await staff
    .getByRole("combobox", { name: "Status", exact: true })
    .last()
    .selectOption("Repair In Progress");
  await staff.getByLabel("Estimated charge").fill("750");
  await staff.getByLabel("Add private note").fill(privateNote);
  await staff.getByRole("button", { name: "Save repair" }).click();
  await staff.getByText(privateNote, { exact: true }).waitFor();
  await staff.getByText(/Repair In Progress ·/).waitFor();
  await staff.reload();
  await staff.locator("details").filter({ hasText: customer }).locator("summary").click();
  await staff.getByText(privateNote, { exact: true }).waitFor();
  await staff
    .getByRole("combobox", { name: "Status", exact: true })
    .last()
    .selectOption("Completed");
  await staff.getByRole("button", { name: "Save repair" }).click();
  await staff.getByText("Recorded completion", { exact: true }).waitFor();
  assert.doesNotMatch(
    await (await guest.request.get("/admin/repairs?q=" + encodeURIComponent(customer))).text(),
    new RegExp(privateNote),
  );

  await staff.goto("/admin/enquiries?q=" + encodeURIComponent(customer));
  await staff.locator("details").filter({ hasText: customer }).locator("summary").click();
  await staff
    .getByRole("combobox", { name: "Status", exact: true })
    .last()
    .selectOption("Resolved");
  await staff.getByRole("button", { name: "Save enquiry" }).click();
  await staff.locator("summary").getByText("Resolved").waitFor();
  await staff.goto("/admin/activity");
  await staff.getByText("Updated enquiry", { exact: true }).first().waitFor();
  await staff.goto("/admin/security");
  await staff.getByRole("heading", { name: "Security", exact: true }).waitFor();
  await staff.getByLabel("Current password").fill(password);
  const rotatedPassword = password + "-rotated";
  await staff.getByLabel("New password", { exact: true }).fill(rotatedPassword);
  await staff.getByLabel("Confirm new password").fill(rotatedPassword);
  staff.once("dialog", (dialog) => dialog.accept());
  await staff.getByRole("button", { name: "Change password and sign out" }).click();
  await staff.waitForURL("**/admin/login?changed=1");
  assert.equal((await admin.request.get("/admin/products/export")).status(), 401);
  await staff.getByLabel("Email").fill(email);
  await staff.getByLabel("Password", { exact: true }).fill(rotatedPassword);
  await staff.getByRole("button", { name: "Sign in" }).click();
  await staff.waitForURL("**/admin");
  await staff.goto("/admin/security");
  await staff.getByLabel("Current password").fill(rotatedPassword);
  await staff.getByLabel("New password", { exact: true }).fill(password);
  await staff.getByLabel("Confirm new password").fill(password);
  staff.once("dialog", (dialog) => dialog.accept());
  await staff.getByRole("button", { name: "Change password and sign out" }).click();
  await staff.waitForURL("**/admin/login?changed=1");
  await staff.getByLabel("Email").fill(email);
  await staff.getByLabel("Password", { exact: true }).fill(password);
  await staff.getByRole("button", { name: "Sign in" }).click();
  await staff.waitForURL("**/admin");
  await staff.getByRole("button", { name: "Sign out" }).click();
  await staff.waitForURL("**/admin/login");
  assert.equal((await admin.request.get("/admin/products/export")).status(), 401);
  assert.deepEqual(runtimeErrors, []);
  console.log(
    "Mobile storefront, booking, enquiries, catalogue mutations, admin and access checks passed.",
  );
} finally {
  await browser.close();
}
