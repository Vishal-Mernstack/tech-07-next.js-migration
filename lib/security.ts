import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { collection, hasDatabase } from "./db";
import { dummyPasswordHash, needsPasswordUpgrade, passwordHash, verifyPassword } from "./password";
import {
  absoluteSessionSeconds,
  idleSessionSeconds,
  isTrustedOrigin,
  secureSessionCookie,
} from "./security-policy";
import { securityWarning } from "./audit";

const sessionCookie = () =>
  secureSessionCookie(process.env) ? "__Host-tech07_admin" : "tech07_admin";
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export async function currentAdmin() {
  const token = (await cookies()).get(sessionCookie())?.value;
  if (!hasDatabase() || !token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const now = new Date();
  const session = await (
    await collection("sessions")
  ).findOneAndUpdate(
    {
      hash: digest(token),
      expiresAt: { $gt: now },
      lastSeenAt: { $gt: new Date(now.getTime() - idleSessionSeconds * 1000) },
    },
    { $max: { lastSeenAt: now } },
    { returnDocument: "after" },
  );
  if (!session) return null;
  const admin = await (
    await collection("profiles")
  ).findOne(
    { email: session.email, active: true, role: "admin" },
    { projection: { email: 1, passwordHash: 1 } },
  );
  return admin && session.credentialVersion === digest(admin.passwordHash) ? admin.email : null;
}

export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) {
    securityWarning("admin_access_denied");
    redirect("/admin/login");
  }
  return admin;
}

export async function verifyOrigin() {
  const request = await headers();
  const host = (process.env.VERCEL ? request.get("x-forwarded-host") : null) || request.get("host");
  const trusted = isTrustedOrigin(request.get("origin"), host, process.env);
  if (!trusted) securityWarning("origin_rejected");
  return trusted;
}

export async function limited(scope: string, maximum: number, minutes: number, identity = "") {
  const request = await headers();
  const ip =
    (process.env.VERCEL ? request.get("x-vercel-forwarded-for") : null)?.split(",").at(0)?.trim() ||
    "unknown";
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
  const saved = user?.passwordHash ?? dummyPasswordHash;
  const valid = await verifyPassword(password, saved);
  if (!user || !valid) return false;
  let credentialHash = saved;
  if (needsPasswordUpgrade(saved)) {
    credentialHash = await passwordHash(password);
    const upgraded = await (
      await collection("profiles")
    ).updateOne(
      { _id: user._id, passwordHash: saved, active: true, role: "admin" },
      { $set: { passwordHash: credentialHash, updatedAt: new Date() } },
    );
    if (!upgraded.matchedCount) return false;
  }
  const token = randomBytes(32).toString("hex");
  const jar = await cookies();
  const previous = jar.get(sessionCookie())?.value;
  if (previous) await (await collection("sessions")).deleteOne({ hash: digest(previous) });
  await (
    await collection("sessions")
  ).insertOne({
    hash: digest(token),
    email,
    expiresAt: new Date(Date.now() + absoluteSessionSeconds * 1000),
    lastSeenAt: new Date(),
    credentialVersion: digest(credentialHash),
  });
  jar.set(sessionCookie(), token, {
    httpOnly: true,
    secure: secureSessionCookie(process.env),
    sameSite: "strict",
    path: "/",
    maxAge: absoluteSessionSeconds,
  });
  return true;
}

export async function closeSession() {
  const jar = await cookies();
  const token = jar.get(sessionCookie())?.value;
  if (token) await (await collection("sessions")).deleteOne({ hash: digest(token) });
  jar.delete(sessionCookie());
}
