// Pure security policy helpers, shared by the runtime and unit tests.
export const absoluteSessionSeconds = 8 * 60 * 60;
export const idleSessionSeconds = 30 * 60;
const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
type Environment = Partial<
  Record<"SITE_URL" | "VERCEL_URL" | "VERCEL_BRANCH_URL" | "VERCEL" | "NODE_ENV", string>
>;

function validOrigin(value: string) {
  try {
    const url = new URL(value);
    if (url.origin !== value || url.username || url.password) return null;
    if (url.protocol === "https:" || (url.protocol === "http:" && loopback.has(url.hostname)))
      return url;
  } catch {
    /* invalid origin */
  }
  return null;
}

export function isTrustedOrigin(origin: string | null, host: string | null, env: Environment) {
  if (!origin || !host) return false;
  const parsed = validOrigin(origin);
  if (!parsed || parsed.host !== host) return false;
  const allowed = [
    env.SITE_URL?.replace(/\/$/, ""),
    env.VERCEL_URL && "https://" + env.VERCEL_URL,
    env.VERCEL_BRANCH_URL && "https://" + env.VERCEL_BRANCH_URL,
  ];
  if (allowed.includes(parsed.origin)) return true;
  // Local development only; deployed production must have an explicit trusted origin.
  return env.NODE_ENV !== "production" && loopback.has(parsed.hostname);
}

export function secureSessionCookie(env: Environment) {
  // The only exception is an explicitly configured local HTTP production smoke test.
  const local = validOrigin(env.SITE_URL?.replace(/\/$/, "") || "");
  return (
    env.NODE_ENV === "production" &&
    !(local?.protocol === "http:" && loopback.has(local.hostname) && !env.VERCEL_URL && !env.VERCEL)
  );
}

export function adminCsp(nonce: string, development = false) {
  return [
    "default-src 'self'",
    "script-src 'self' 'nonce-" +
      nonce +
      "' 'strict-dynamic'" +
      (development ? " 'unsafe-eval'" : ""),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://ik.imagekit.io",
    "font-src 'self'",
    "connect-src 'self'" + (development ? " ws: wss:" : ""),
    "object-src 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
