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
  RateLimiter,
} from "./lib/security";

const pageLimiter = new RateLimiter({ maxRequests: 120, windowMs: 60_000 });
const probeLimiter = new RateLimiter({ maxRequests: 15, windowMs: 60_000 });

function rateLimitHeaders(limit: number, remaining: number, resetAt: number): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(Math.ceil(resetAt / 1000)),
  };
}

function retryAfterSeconds(resetAt: number): string {
  return String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)));
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const clientIp = getClientIp(request.headers);

  // 1) Reject spoofed Next.js internal headers.
  if (hasBlockedInternalHeaders(request.headers)) {
    return NextResponse.json(
      { error: "Forbidden" },
      {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  // 2) Reject known vulnerability scanners and exploit tools.
  if (isBlockedUserAgent(request.headers.get("user-agent"))) {
    return NextResponse.json(
      { error: "Forbidden" },
      {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  // 3) Rate-limit and block API / scanner probe paths.
  if (isApiPath(pathname) || isBlockedProbePath(pathname)) {
    const probeRate = probeLimiter.check(clientIp);
    if (!probeRate.allowed) {
      return NextResponse.json(
        { error: "Too Many Requests" },
        {
          status: 429,
          headers: {
            "Retry-After": retryAfterSeconds(probeRate.resetAt),
            ...rateLimitHeaders(probeRate.limit, probeRate.remaining, probeRate.resetAt),
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow",
          },
        },
      );
    }

    if (isBlockedProbePath(pathname)) {
      return NextResponse.json(
        { error: "Forbidden" },
        {
          status: 403,
          headers: {
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow",
          },
        },
      );
    }

    if (isApiPath(pathname)) {
      if (!isAllowedMethod(request.method)) {
        return NextResponse.json(
          { error: "Method Not Allowed" },
          {
            status: 405,
            headers: {
              Allow: "GET, HEAD",
              "Cache-Control": "no-store",
              "X-Robots-Tag": "noindex, nofollow",
            },
          },
        );
      }

      return NextResponse.json(
        { error: "Not Found" },
        {
          status: 404,
          headers: {
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow",
          },
        },
      );
    }
  }

  // 4) Enforce read-only HTTP methods on regular routes.
  if (!isAllowedMethod(request.method)) {
    return NextResponse.json(
      { error: "Method Not Allowed" },
      {
        status: 405,
        headers: {
          Allow: "GET, HEAD, OPTIONS",
          "Cache-Control": "no-store",
        },
      },
    );
  }

  // 5) Rate-limit normal page requests.
  const pageRate = pageLimiter.check(clientIp);
  if (!pageRate.allowed) {
    return NextResponse.json(
      { error: "Too Many Requests" },
      {
        status: 429,
        headers: {
          "Retry-After": retryAfterSeconds(pageRate.resetAt),
          ...rateLimitHeaders(pageRate.limit, pageRate.remaining, pageRate.resetAt),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  // 6) Build a fresh per-request CSP nonce.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV !== "production";
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  const isHttps = request.nextUrl.protocol === "https:" || forwardedProto === "https";
  const csp = buildContentSecurityPolicy({ nonce, isDev, isHttps });

  // 7) Forward nonce + CSP to Next.js Server Components and return CSP + rate-limit headers.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-RateLimit-Limit", String(pageRate.limit));
  response.headers.set("X-RateLimit-Remaining", String(pageRate.remaining));
  response.headers.set("X-RateLimit-Reset", String(Math.ceil(pageRate.resetAt / 1000)));

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|favicon.ico).*)"],
};
