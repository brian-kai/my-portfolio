import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  buildContentSecurityPolicy,
  getClientIp,
  hasBlockedInternalHeaders,
  isAllowedMethod,
  isApiPath,
  isBlockedProbePath,
  isBlockedUserAgent,
  monotonicNow,
  RateLimiter,
  type RateLimitResult,
} from "./lib/security";

const pageLimiter = new RateLimiter({ maxRequests: 120, windowMs: 60_000 });
// The client router prefetches every link in view, so a reader skimming the site sends several
// router requests per page; they get a budget of their own.
const routerLimiter = new RateLimiter({ maxRequests: 600, windowMs: 60_000 });
const probeLimiter = new RateLimiter({ maxRequests: 15, windowMs: 60_000 });

const NOINDEX = { "X-Robots-Tag": "noindex, nofollow" };

function rateLimitHeaders({ limit, remaining, resetAt }: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(Math.ceil(resetAt / 1000)),
  };
}

/** An answer from the proxy itself (Next.js never sees the request); never cached. */
function refuse(status: number, error: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ error }, { status, headers: { ...headers, "Cache-Control": "no-store" } });
}

function tooManyRequests(rate: RateLimitResult, headers: Record<string, string> = {}) {
  const retryAfter = Math.max(1, Math.ceil((rate.resetAt - monotonicNow()) / 1000));
  return refuse(429, "Too Many Requests", { "Retry-After": String(retryAfter), ...rateLimitHeaders(rate), ...headers });
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const clientIp = getClientIp(request.headers);

  // 1) Reject spoofed Next.js internal headers and known vulnerability scanners.
  if (hasBlockedInternalHeaders(request.headers) || isBlockedUserAgent(request.headers.get("user-agent"))) {
    return refuse(403, "Forbidden");
  }

  // 2) Scanner probes and the API (the site has none) never reach Next.js and are never indexed.
  const isProbe = isBlockedProbePath(pathname);
  if (isProbe || isApiPath(pathname)) {
    const probeRate = probeLimiter.check(clientIp);
    if (!probeRate.allowed) return tooManyRequests(probeRate, NOINDEX);
    if (isProbe) return refuse(403, "Forbidden", NOINDEX);
    if (!isAllowedMethod(request.method)) return refuse(405, "Method Not Allowed", { Allow: "GET, HEAD, OPTIONS", ...NOINDEX });
    return refuse(404, "Not Found", NOINDEX);
  }

  // 3) Pages are read-only. Next.js has no handler for OPTIONS (pages answer 400, public files
  //    500), so the proxy answers it.
  if (!isAllowedMethod(request.method)) {
    return refuse(405, "Method Not Allowed", { Allow: "GET, HEAD, OPTIONS" });
  }
  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: { Allow: "GET, HEAD, OPTIONS", "Cache-Control": "no-store" },
    });
  }

  // 4) Rate-limit page requests. Requests from the client router (navigations and the prefetches
  //    it sends for every link in view) are counted apart, so they can never lock a reader out of
  //    the pages they open. Next.js strips the router's other headers before the proxy runs;
  //    next-url is the one left.
  const pageRate = (request.headers.has("next-url") ? routerLimiter : pageLimiter).check(clientIp);
  if (!pageRate.allowed) return tooManyRequests(pageRate);

  // 5) A fresh CSP nonce per request, given to the Server Components and sent with the page.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  const csp = buildContentSecurityPolicy({
    nonce,
    isDev: process.env.NODE_ENV !== "production",
    isHttps: request.nextUrl.protocol === "https:" || forwardedProto === "https",
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  for (const [name, value] of Object.entries(rateLimitHeaders(pageRate))) response.headers.set(name, value);
  return response;
}

export const config = {
  // Static assets and optimized images need no CSP and must not count against a reader's budget.
  matcher: ["/((?!_next/static(?:/|$)|_next/image(?:/|$)|(?:favicon\\.ico|icon\\.svg|apple-icon\\.png)$).*)"],
};
