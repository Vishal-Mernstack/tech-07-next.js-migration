import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { adminCsp } from "./lib/security-policy";

export function proxy(request: NextRequest) {
  const nonce = randomBytes(18).toString("base64");
  const policy = adminCsp(nonce, process.env.NODE_ENV === "development");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (process.env.NODE_ENV === "production" && process.env.VERCEL)
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
  return response;
}
export const config = { matcher: "/admin/:path*" };
