import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
export async function passwordHash(password: string, salt = randomBytes(16).toString("hex")) {
  const key = (await derive(password, salt, 64)) as Buffer;
  return salt + ":" + key.toString("hex");
}
export async function verifyPassword(password: string, saved: string) {
  const [salt, digest] = saved.split(":");
  if (!/^[a-f0-9]{32}$/.test(salt ?? "") || !/^[a-f0-9]{128}$/.test(digest ?? "")) return false;
  const actual = await passwordHash(password, salt);
  return timingSafeEqual(Buffer.from(actual), Buffer.from(saved));
}
