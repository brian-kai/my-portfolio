import assert from "node:assert/strict";
import test from "node:test";
import { RateLimiter, getClientIp, getStaticSecurityHeaders, isSafeHref } from "../lib/security";

// The generated hrefs in security.property.test.ts use ASCII domains and lowercase schemes.
test("isSafeHref handles Unicode paths, mixed-case schemes and malformed destinations", () => {
  for (const href of ["https://www.linkedin.com/in/凱浚-黃-8197523a9", "HTTPS://EXAMPLE.COM/path", "MAILTO:user@example.com?subject=Hello"]) {
    assert.ok(isSafeHref(href), href);
  }
  for (const href of ["#bad fragment", "https://", "http://", "mailto:", "mailto:not-an-email", "ftp://example.com", "tel:+123456789", "evil.com"]) {
    assert.ok(!isSafeHref(href), href);
  }
});

test("getClientIp falls back only after sanitizing the first hop, and truncates long keys", () => {
  assert.equal(getClientIp(new Headers({ "x-real-ip": "2001:db8::1" })), "2001:db8::1");
  assert.equal(getClientIp(new Headers()), "unknown");
  assert.equal(getClientIp(new Headers({ "x-forwarded-for": "   !@#$   ", "x-real-ip": "10.0.0.5" })), "10.0.0.5");
  assert.equal(getClientIp(new Headers({ "x-forwarded-for": "192.168.1.1<script>" })), "192.168.1.1script");
  assert.equal(getClientIp(new Headers({ "x-forwarded-for": "a".repeat(100) })), "a".repeat(64));
});

test("RateLimiter evicts the oldest client without scanning the client map", (t) => {
  // L7: restarting a Map iterator walks deleted slots on V8. Check the operation here.
  // bench:gate measures the cost at three table sizes without timing a busy test runner.
  const limiter = new RateLimiter({ maxRequests: 1, windowMs: 1000, maxEntries: 2 });
  const entries = Reflect.get(limiter, "entries") as Map<string, unknown>;
  for (const method of [Symbol.iterator, "keys", "values", "entries", "forEach"] as const) {
    t.mock.method(entries, method, () => assert.fail("eviction scanned the client map"));
  }
  limiter.check("oldest", 0);
  limiter.check("recent", 1);
  assert.ok(limiter.check("new", 2).allowed);
  assert.ok(!limiter.check("recent", 3).allowed);
  assert.ok(limiter.check("oldest", 4).allowed);
});

test("getStaticSecurityHeaders includes all hardened static headers", () => {
  const headers = getStaticSecurityHeaders();
  const map = new Map(headers.map((entry) => [entry.key, entry.value]));

  assert.equal(map.get("X-Content-Type-Options"), "nosniff");
  assert.equal(map.get("X-Frame-Options"), "DENY");
  assert.equal(map.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.equal(
    map.get("Permissions-Policy"),
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()",
  );
  assert.equal(map.get("X-DNS-Prefetch-Control"), "off");
  assert.equal(map.get("X-Permitted-Cross-Domain-Policies"), "none");
  assert.equal(map.get("Cross-Origin-Opener-Policy"), "same-origin");
  assert.equal(map.get("Cross-Origin-Resource-Policy"), "same-origin");
  assert.equal(map.get("Strict-Transport-Security"), "max-age=63072000; includeSubDomains; preload");
});
