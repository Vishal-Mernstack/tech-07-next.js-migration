import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const base = "http://127.0.0.1:3219";
const env = { ...process.env, SITE_URL: base };
env.MONGODB_URI = "";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3219"],
  { env, stdio: "inherit" },
);
try {
  let login;
  for (let i = 0; i < 40; i++) {
    try {
      login = await fetch(base + "/admin/login");
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  assert.ok(login, "Production server did not start");
  assert.equal(login.status, 200);
  assert.match(login.headers.get("x-robots-tag"), /noindex/);
  assert.match(login.headers.get("cache-control"), /no-store/);
  assert.equal(login.headers.get("referrer-policy"), "no-referrer");
  const csp = login.headers.get("content-security-policy");
  const nonce = csp.match(/'nonce-([^']+)'/)?.[1];
  assert.ok(nonce, "Missing production script nonce");
  assert.doesNotMatch(csp, /unsafe-eval/);
  const html = await login.text();
  assert.match(html, /Administrator sign-in is not configured yet/);
  assert.ok(
    html.includes('nonce="' + nonce + '"'),
    "Next.js scripts must receive the response's nonce",
  );
  const next = await fetch(base + "/admin/login");
  assert.notEqual(next.headers.get("content-security-policy"), csp, "Nonce reused");
  for (const path of [
    "/admin",
    "/admin/products",
    "/admin/products/new",
    "/admin/brands",
    "/admin/categories",
    "/admin/services",
    "/admin/repairs",
    "/admin/enquiries",
    "/admin/media",
    "/admin/settings",
    "/admin/activity",
    "/admin/security",
  ]) {
    const response = await fetch(base + path, { redirect: "manual" });
    assert.ok([303, 307, 308].includes(response.status), path + ": " + response.status);
    assert.match(response.headers.get("location"), /\/admin\/login$/);
  }
  for (const path of ["/admin/products/export", "/admin/repairs/000000000000000000000000/image"]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 401);
    assert.match(response.headers.get("cache-control"), /no-store/);
  }
  assert.equal((await fetch(base + "/")).status, 200);
  console.log(
    "PASS: nonce and cache headers, 12 protected route redirects, 2 inaccessible private endpoints and public storefront.",
  );
} finally {
  server.kill();
}
