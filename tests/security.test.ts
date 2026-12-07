import assert from "node:assert/strict";
import { test } from "node:test";
import { scryptSync } from "node:crypto";
import {
  needsPasswordUpgrade,
  passwordHash,
  verifyPassword,
  dummyPasswordHash,
} from "../lib/password.ts";
import {
  adminCsp,
  isTrustedOrigin,
  secureSessionCookie,
  absoluteSessionSeconds,
  idleSessionSeconds,
} from "../lib/security-policy.ts";
import {
  productSchema,
  mediaUrl,
  settingsSchema,
  passwordChangeSchema,
} from "../lib/validation.ts";
import { seedProducts, defaultSettings } from "../lib/content.ts";
import { exportProducts } from "../lib/csv.ts";

test("production origin policy rejects spoofed origins, alternate protocols and malformed values", () => {
  const env = {
    NODE_ENV: "production",
    SITE_URL: "https://tech07.example",
    VERCEL_URL: "tech07-preview.vercel.app",
  };
  assert.equal(isTrustedOrigin("https://tech07.example", "tech07.example", env), true);
  assert.equal(
    isTrustedOrigin("https://tech07-preview.vercel.app", "tech07-preview.vercel.app", env),
    true,
  );
  for (const origin of [
    null,
    "null",
    "https://evil.example",
    "http://tech07.example",
    "https://tech07.example.evil.example",
    "https://tech07.example/path",
    "https://user@tech07.example",
    "https://tech07.example:444",
  ]) {
    assert.equal(isTrustedOrigin(origin, "tech07.example", env), false);
  }
  assert.equal(isTrustedOrigin("https://evil.example", "evil.example", env), false);
  assert.equal(isTrustedOrigin("https://tech07.example", "evil.example", env), false);
  assert.equal(
    isTrustedOrigin("https://tech07.example", "tech07.example", { NODE_ENV: "production" }),
    false,
  );
  assert.equal(
    isTrustedOrigin("http://localhost:3000", "localhost:3000", { NODE_ENV: "development" }),
    true,
  );
});
test("cookie flags use secure HTTPS production except explicit local test; expiry policies are bounded", () => {
  assert.equal(
    secureSessionCookie({ NODE_ENV: "production", SITE_URL: "https://tech07.example" }),
    true,
  );
  assert.equal(
    secureSessionCookie({ NODE_ENV: "production", SITE_URL: "http://localhost:3000", VERCEL: "1" }),
    true,
  );
  assert.equal(
    secureSessionCookie({ NODE_ENV: "production", SITE_URL: "http://localhost:3000" }),
    false,
  );
  assert.equal(idleSessionSeconds, 1800);
  assert.equal(absoluteSessionSeconds, 28800);
});
test("production CSP uses a nonce, denies framing and prohibits arbitrary scripts", () => {
  const csp = adminCsp("safe-nonce");
  assert.match(csp, /script-src 'self' 'nonce-safe-nonce' 'strict-dynamic';/);
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /form-action 'self'/);
});
test("legacy scrypt passwords still verify and malformed hashes fail without throwing", async () => {
  const secret = "Legacy test credential only";
  const salt = "a".repeat(32);
  const old = salt + ":" + scryptSync(secret, salt, 64).toString("hex");
  assert.equal(needsPasswordUpgrade(old), true);
  assert.equal(await verifyPassword(secret, old), true);
  const updated = await passwordHash(secret);
  assert.match(updated, /^scrypt-v2:/);
  assert.equal(needsPasswordUpgrade(updated), false);
  assert.equal(await verifyPassword(secret, updated), true);
  assert.equal(await verifyPassword(secret, updated + ":garbage"), false);
  assert.equal(await verifyPassword(secret, dummyPasswordHash), false);
});
test("catalogue and settings reject NoSQL operator objects and unsafe media URLs", () => {
  assert.equal(productSchema.safeParse({ ...seedProducts[0], sku: { $ne: "" } }).success, false);
  assert.equal(
    settingsSchema.safeParse({ ...defaultSettings, instagram: "javascript:alert(1)" }).success,
    false,
  );
  for (const url of [
    "http://ik.imagekit.io/account/catalogue/a.png",
    "https://ik.imagekit.io.evil.test/catalogue/a.png",
    "https://ik.imagekit.io/account/tech07/repair-private/a.png",
    "https://ik.imagekit.io/account/catalogue/a.png?x=1",
  ]) {
    assert.equal(mediaUrl.safeParse(url).success, false);
  }
  assert.match(exportProducts([{ ...seedProducts[0], description: "  =1+1" }]), /"'  =1\+1"/);
});

test("password changes require 15 characters, matching confirmation and a different password", () => {
  const current = "a sufficiently long current password";
  const next = "unique new secure password";
  assert.equal(passwordChangeSchema.safeParse({ current, next, confirm: next }).success, true);
  assert.equal(
    passwordChangeSchema.safeParse({ current, next: "12345678901234", confirm: "12345678901234" })
      .success,
    false,
  );
  assert.equal(passwordChangeSchema.safeParse({ current, next, confirm: current }).success, false);
  assert.equal(
    passwordChangeSchema.safeParse({ current, next: current, confirm: current }).success,
    false,
  );
});
