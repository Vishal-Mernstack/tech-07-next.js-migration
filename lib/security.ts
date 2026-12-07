import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { collection, hasDatabase } from "./db";
import { verifyPassword } from "./password";

const sessionCookie = "tech07_admin";
const ttl = 12 * 3600;
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const fallbackHash = "0".repeat(32) + ":" + "0".repeat(128);

export async function currentAdmin() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!hasDatabase() || !token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const session = await (
    await collection("sessions")
  ).findOne({ hash: digest(token), expiresAt: { $gt: new Date() } });
  if (!session) return null;
  const admin = await (
    await collection("profiles")
  ).findOne({ email: session.email, active: true, role: "admin" }, { projection: { email: 1 } });
  return admin?.email ?? null;
}

export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function verifyOrigin() {
  const request = await headers();
  const origin = request.get("origin");
  const host = request.get("x-forwarded-host") || request.get("host");
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return ["http:", "https:"].includes(parsed.protocol) && parsed.host === host;
  } catch {
    return false;
  }
}

export async function limited(scope: string, maximum: number, minutes: number, identity = "") {
  const request = await headers();
  const ip =
    (request.get("x-vercel-forwarded-for") || request.get("x-forwarded-for"))
      ?.split(",")
      .at(0)
      ?.trim() || "unknown";
  const length = minutes * 60_000;
  const window = Math.floor(Date.now() / length);
  const key = digest(scope + "|" + (identity || ip) + "|" + window);
  const rows = await collection("limits");
  let result;
  try {
    result = await rows.findOneAndUpdate(
      { key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * length) } },
      { upsert: true, returnDocument: "after" },
    );
  } catch (error) {
    if (!(error instanceof Error) || !("code" in error) || error.code !== 11000) throw error;
    result = await rows.findOneAndUpdate(
      { key },
      { $inc: { count: 1 } },
      { returnDocument: "after" },
    );
  }
  return !result || result.count > maximum;
}

export async function openSession(email: string, password: string) {
  const user = await (await collection("profiles")).findOne({ email, role: "admin", active: true });
  const valid = await verifyPassword(password, user?.passwordHash ?? fallbackHash);
  if (!user || !valid) return false;
  const token = randomBytes(32).toString("hex");
  const jar = await cookies();
  const previous = jar.get(sessionCookie)?.value;
  if (previous) await (await collection("sessions")).deleteOne({ hash: digest(previous) });
  await (
    await collection("sessions")
  ).insertOne({ hash: digest(token), email, expiresAt: new Date(Date.now() + ttl * 1000) });
  jar.set(sessionCookie, token, {
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production" &&
      process.env.SITE_URL?.startsWith("http://localhost") !== true,
    sameSite: "lax",
    path: "/",
    maxAge: ttl,
  });
  return true;
}

export async function closeSession() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  if (token) await (await collection("sessions")).deleteOne({ hash: digest(token) });
  jar.delete(sessionCookie);
}
