import { collection } from "./db";

// Security telemetry excludes credentials, session tokens and customer data.
export async function recordAudit(actor: string, action: string, target: string) {
  try {
    await (await collection("audit")).insertOne({ actor, action, target, createdAt: new Date() });
  } catch {
    console.error("TECH07 audit write failed", { action });
  }
}
export function securityWarning(event: string) {
  console.warn("TECH07 security", { event });
}
