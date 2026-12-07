import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Current OWASP-recommended scrypt cost with a smaller memory footprint for serverless.
const cost = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const version = "scrypt-v2";
const legacy = /^[a-f0-9]{32}:[a-f0-9]{128}$/;
const current = /^scrypt-v2:[a-f0-9]{32}:[a-f0-9]{128}$/;

function derive(password: string, salt: string, modern: boolean): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, modern ? cost : {}, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}
export async function passwordHash(password: string, salt = randomBytes(16).toString("hex")) {
  if (!/^[a-f0-9]{32}$/.test(salt)) throw new Error("Invalid salt");
  return version + ":" + salt + ":" + (await derive(password, salt, true)).toString("hex");
}
export const needsPasswordUpgrade = (saved: string) => legacy.test(saved);
export const dummyPasswordHash = version + ":" + "0".repeat(32) + ":" + "0".repeat(128);

export async function verifyPassword(password: string, saved: string) {
  const modern = current.test(saved);
  if (!modern && !legacy.test(saved)) return false;
  const [salt, digest] = modern ? saved.split(":").slice(1) : saved.split(":");
  const actual = await derive(password, salt, modern);
  return timingSafeEqual(actual, Buffer.from(digest, "hex"));
}
