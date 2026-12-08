import assert from "node:assert/strict";
import test from "node:test";
import type * as SecurityModule from "../lib/security";

const {
  RateLimiter,
  buildContentSecurityPolicy,
  getClientIp,
  getStaticSecurityHeaders,
  hasBlockedInternalHeaders,
  isAllowedMethod,
  isApiPath,
  isBlockedProbePath,
  isBlockedUserAgent,
  isSafeHref,
  safeJsonLdStringify,
} = (await import(new URL("../lib/security.ts", import.meta.url).href)) as typeof SecurityModule;

test("isSafeHref allows safe paths, anchors, http(s), and mailto URLs", () => {
  assert.equal(isSafeHref("/"), true);
  assert.equal(isSafeHref("/llama-marketing-system"), true);
  assert.equal(isSafeHref("/file/Huang_Kai-Chun_Resume.pdf"), true);
  assert.equal(isSafeHref("/projects?view=all#top"), true);
  assert.equal(isSafeHref("#"), true);
  assert.equal(isSafeHref("#projects"), true);
  assert.equal(isSafeHref("https://github.com/brian-kai"), true);
  assert.equal(isSafeHref("http://localhost:3000/test"), true);
  assert.equal(isSafeHref("https://www.linkedin.com/in/凱浚-黃-8197523a9"), true);
  assert.equal(isSafeHref("HTTPS://EXAMPLE.COM/path"), true);
  assert.equal(isSafeHref("mailto:someone.name@example.com"), true);
  assert.equal(isSafeHref("MAILTO:user@example.com?subject=Hello"), true);
});

test("isSafeHref rejects protocol-relative, dangerous schemes, and whitespace/control tricks", () => {
  assert.equal(isSafeHref(""), false);
  assert.equal(isSafeHref("   "), false);
  assert.equal(isSafeHref("//evil.com"), false);
  assert.equal(isSafeHref("///evil.com"), false);
  assert.equal(isSafeHref("/\\evil.com"), false);
  assert.equal(isSafeHref("/ /evil.com"), false);
  assert.equal(isSafeHref(" /projects"), false);
  assert.equal(isSafeHref("/projects "), false);
  assert.equal(isSafeHref("/\t/evil.com"), false);
  assert.equal(isSafeHref("/\n/evil.com"), false);
  assert.equal(isSafeHref("/\u0000/evil.com"), false);
  assert.equal(isSafeHref("#bad fragment"), false);
  assert.equal(isSafeHref("javascript:alert(1)"), false);
  assert.equal(isSafeHref("JAVASCRIPT:alert(1)"), false);
  assert.equal(isSafeHref(" javascript:alert(1)"), false);
  assert.equal(isSafeHref("java\tscript:alert(1)"), false);
  assert.equal(isSafeHref("java\nscript:alert(1)"), false);
  assert.equal(isSafeHref("\u0001javascript:alert(1)"), false);
  assert.equal(isSafeHref("data:text/html,<script>alert(1)</script>"), false);
  assert.equal(isSafeHref("vbscript:msgbox(1)"), false);
  assert.equal(isSafeHref("file:///etc/passwd"), false);
  assert.equal(isSafeHref("ftp://example.com"), false);
  assert.equal(isSafeHref("tel:+123456789"), false);
  assert.equal(isSafeHref("https://"), false);
  assert.equal(isSafeHref("http://"), false);
  assert.equal(isSafeHref("mailto:"), false);
  assert.equal(isSafeHref("mailto:not-an-email"), false);
  assert.equal(isSafeHref("evil.com"), false);
});

test("safeJsonLdStringify escapes HTML-significant characters while staying valid JSON", () => {
  const payload = {
    name: "Kevin </script><script>alert(1)</script>",
    note: "A & B > C < D",
  };
  const encoded = safeJsonLdStringify(payload);
  assert.equal(encoded.includes("<"), false);
  assert.equal(encoded.includes(">"), false);
  assert.equal(encoded.includes("&"), false);
  assert.equal(encoded.includes("\\u003c/script\\u003e"), true);
  assert.equal(encoded.includes("\\u0026"), true);
  assert.deepEqual(JSON.parse(encoded), payload);
});

test("isAllowedMethod allows only GET, HEAD, and OPTIONS case-insensitively", () => {
  assert.equal(isAllowedMethod("GET"), true);
  assert.equal(isAllowedMethod("get"), true);
  assert.equal(isAllowedMethod("Head"), true);
  assert.equal(isAllowedMethod("OPTIONS"), true);
  assert.equal(isAllowedMethod("POST"), false);
  assert.equal(isAllowedMethod("PUT"), false);
  assert.equal(isAllowedMethod("DELETE"), false);
  assert.equal(isAllowedMethod("PATCH"), false);
  assert.equal(isAllowedMethod("TRACE"), false);
  assert.equal(isAllowedMethod(""), false);
});

test("isBlockedProbePath blocks scanner probes case-insensitively and allows security.txt & valid routes", () => {
  assert.equal(isBlockedProbePath("/.well-known/security.txt"), false);
  assert.equal(isBlockedProbePath("/.WELL-KNOWN/security.txt"), false);
  assert.equal(isBlockedProbePath("/"), false);
  assert.equal(isBlockedProbePath("/conference"), false);
  assert.equal(isBlockedProbePath("/llama-marketing-system"), false);
  assert.equal(isBlockedProbePath("/file/Huang_Kai-Chun_Resume.pdf"), false);
  assert.equal(isBlockedProbePath("/robots.txt"), false);
  assert.equal(isBlockedProbePath("/sitemap.xml"), false);
  assert.equal(isBlockedProbePath("/blog"), false);
  assert.equal(isBlockedProbePath("/old-page"), false);

  const blockedPaths = [
    "/.env",
    "/.ENV.local",
    "/.env.production",
    "/sub/.env",
    "/.git/config",
    "/.GIT/HEAD",
    "/.svn/entries",
    "/.htaccess",
    "/.DS_Store",
    "/wp-admin",
    "/wp-admin/install.php",
    "/wp-login.php",
    "/wp-content/themes/x",
    "/wp-includes/version.php",
    "/xmlrpc.php",
    "/phpinfo",
    "/phpinfo.php",
    "/phpmyadmin/index.php",
    "/cgi-bin/luci",
    "/actuator/env",
    "/server-status",
    "/graphql",
    "/admin",
    "/ADMIN/login",
    "/console",
    "/index.php",
    "/login.asp",
    "/default.aspx",
    "/shell.jsp",
    "/dump.sql",
    "/site.bak",
    "/config.old",
    "/config.orig",
    "/php.ini",
    "/app.log",
    "/deploy.sh",
    "/docker-compose.yml",
    "/settings.yaml",
    "/pyproject.toml",
    "/prod.env",
    "/%2eenv",
    "/%2egit/config",
  ];

  for (const path of blockedPaths) {
    assert.equal(isBlockedProbePath(path), true, `Expected ${path} to be blocked`);
  }
});

test("isApiPath matches /api and /api/* case-insensitively without false positives", () => {
  assert.equal(isApiPath("/api"), true);
  assert.equal(isApiPath("/api/"), true);
  assert.equal(isApiPath("/api/health"), true);
  assert.equal(isApiPath("/API/v1/users"), true);
  assert.equal(isApiPath("/api-docs"), false);
  assert.equal(isApiPath("/apiv1"), false);
  assert.equal(isApiPath("/conference"), false);
});

test("isBlockedUserAgent blocks exploit scanners and never blocks legitimate browsers/crawlers", () => {
  const blocked = [
    "sqlmap/1.7#stable",
    "Mozilla/5.00 (Nikto/2.1.6)",
    "Nessus SOAP v0.0.1",
    "masscan/1.3",
    "Mozilla/5.0 zgrab/0.x",
    "Mozilla/5.0 (compatible; Nmap Scripting Engine)",
    "Nuclei - Open-source project",
    "DirBuster-1.0-RC1",
    "gobuster/3.6",
    "ffuf/2.1.0",
    "WPScan v3.8.25",
    "Acunetix-Product",
    "Havij",
    "OpenVAS",
    "Netsparker",
    "BurpSuite",
    "HTTrack 3.0x",
    "Scrapy/2.11.0",
  ];

  for (const ua of blocked) {
    assert.equal(isBlockedUserAgent(ua), true, `Expected UA "${ua}" to be blocked`);
  }

  const allowed: Array<string | null> = [
    null,
    "",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36",
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 (compatible; Bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "DuckDuckBot/1.0; (+http://duckduckgo.com/duckduckbot.html)",
    "LinkedInBot/1.0 (compatible; Mozilla/5.0)",
    "Twitterbot/1.0",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
    "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
    "Line/14.0.0",
    "OpenMapClient/1.0",
  ];

  for (const ua of allowed) {
    assert.equal(isBlockedUserAgent(ua), false, `Expected UA "${String(ua)}" to be allowed`);
  }
});

test("hasBlockedInternalHeaders detects spoofed Next.js internal headers", () => {
  const internalHeaders = [
    "x-middleware-subrequest",
    "x-middleware-invoke",
    "x-invoke-path",
    "x-invoke-query",
    "x-middleware-override-headers",
    "x-now-route-matches",
  ];

  for (const headerName of internalHeaders) {
    const headers = new Headers({ [headerName]: "1" });
    assert.equal(hasBlockedInternalHeaders(headers), true, `Expected ${headerName} to be detected`);
  }

  const normalHeaders = new Headers({
    accept: "text/html",
    "user-agent": "Mozilla/5.0",
    "x-forwarded-for": "203.0.113.10",
  });
  assert.equal(hasBlockedInternalHeaders(normalHeaders), false);
});

test("getClientIp extracts first forwarded IP, sanitizes invalid chars, and caps at 64 chars", () => {
  assert.equal(
    getClientIp(new Headers({ "x-forwarded-for": "203.0.113.10, 10.0.0.1", "x-real-ip": "198.51.100.2" })),
    "203.0.113.10",
  );
  assert.equal(getClientIp(new Headers({ "x-real-ip": "2001:db8::1" })), "2001:db8::1");
  assert.equal(getClientIp(new Headers()), "unknown");
  assert.equal(getClientIp(new Headers({ "x-forwarded-for": "   !@#$   ", "x-real-ip": "10.0.0.5" })), "10.0.0.5");
  assert.equal(getClientIp(new Headers({ "x-forwarded-for": "192.168.1.1<script>" })), "192.168.1.1script");

  const longIp = "a".repeat(100);
  const extracted = getClientIp(new Headers({ "x-forwarded-for": longIp }));
  assert.equal(extracted.length, 64);
  assert.equal(extracted, "a".repeat(64));
});

test("RateLimiter enforces limits, resets after window, and evicts expired/oldest entries", () => {
  const limiter = new RateLimiter({ maxRequests: 2, windowMs: 1_000, maxEntries: 2 });

  const r1 = limiter.check("ip-1", 100);
  assert.deepEqual(r1, { allowed: true, limit: 2, remaining: 1, resetAt: 1_100 });

  const r2 = limiter.check("ip-1", 200);
  assert.deepEqual(r2, { allowed: true, limit: 2, remaining: 0, resetAt: 1_100 });

  const r3 = limiter.check("ip-1", 300);
  assert.deepEqual(r3, { allowed: false, limit: 2, remaining: 0, resetAt: 1_100 });

  // Window resets once now >= resetAt.
  const r4 = limiter.check("ip-1", 1_100);
  assert.deepEqual(r4, { allowed: true, limit: 2, remaining: 1, resetAt: 2_100 });

  // Fill to maxEntries = 2, then add a 3rd active key so oldest ("ip-1") is evicted.
  limiter.check("ip-2", 1_200);
  limiter.check("ip-3", 1_300);

  // "ip-1" was evicted before inserting "ip-3", so checking it starts a fresh full quota.
  const r5 = limiter.check("ip-1", 1_400);
  assert.deepEqual(r5, { allowed: true, limit: 2, remaining: 1, resetAt: 2_400 });

  // Expired entries are evicted before newer active entries.
  const expiredFirst = new RateLimiter({ maxRequests: 2, windowMs: 1_000, maxEntries: 2 });
  expiredFirst.check("old-expired", 0);
  expiredFirst.check("still-active", 900);
  expiredFirst.check("new-caller", 1_500);
  const activeHit = expiredFirst.check("still-active", 1_600);
  assert.deepEqual(activeHit, { allowed: true, limit: 2, remaining: 0, resetAt: 1_900 });

  // Default maxEntries handles > 10_000 unique spoofed keys without failing.
  const defaultBounded = new RateLimiter({ maxRequests: 5, windowMs: 60_000 });
  for (let i = 0; i < 10_050; i += 1) {
    const res = defaultBounded.check(`spoof-${i}`, 10_000);
    assert.equal(res.allowed, true);
  }
});

test("RateLimiter.check costs the same with 1,000 or 50,000 clients tracked (eviction is O(1))", () => {
  // With a full table every new client evicts one. Evicting by scanning the Map from its start
  // made each check O(n): ~13 µs at 50,000 clients against ~1 µs at 1,000 (INVARIANTS.md, L7).
  const nsPerCheck = (capacity: number) => {
    const limiter = new RateLimiter({ maxRequests: 1, windowMs: 60_000, maxEntries: capacity });
    for (let i = 0; i < capacity; i += 1) limiter.check(`old-${i}`, 0);
    const keys = Array.from({ length: 20_000 }, (_, i) => `new-${i}`);
    const started = process.hrtime.bigint();
    for (const key of keys) limiter.check(key, 1);
    return Number(process.hrtime.bigint() - started) / keys.length;
  };
  nsPerCheck(1_000); // JIT warm-up
  const small = Math.min(nsPerCheck(1_000), nsPerCheck(1_000));
  const large = Math.min(nsPerCheck(50_000), nsPerCheck(50_000));
  assert.ok(large < small * 5, `${large.toFixed(0)} ns per check at 50,000 clients, ${small.toFixed(0)} ns at 1,000`);
});

test("buildContentSecurityPolicy constructs strict prod/https and dev/http policies", () => {
  const prodHttps = buildContentSecurityPolicy({ nonce: "test-nonce", isDev: false, isHttps: true });
  assert.equal(prodHttps.includes("default-src 'self'"), true);
  assert.equal(prodHttps.includes("script-src 'self' 'nonce-test-nonce' 'strict-dynamic'"), true);
  assert.equal(prodHttps.includes("'unsafe-eval'"), false);
  assert.equal(prodHttps.includes("style-src 'self' 'unsafe-inline'"), true);
  assert.equal(prodHttps.includes("img-src 'self' data: blob:"), true);
  assert.equal(prodHttps.includes("font-src 'self'"), true);
  assert.equal(prodHttps.includes("connect-src 'self';"), true);
  assert.equal(prodHttps.includes("ws:"), false);
  assert.equal(prodHttps.includes("object-src 'none'"), true);
  assert.equal(prodHttps.includes("base-uri 'self'"), true);
  assert.equal(prodHttps.includes("form-action 'self'"), true);
  assert.equal(prodHttps.includes("frame-ancestors 'none'"), true);
  assert.equal(prodHttps.includes("frame-src 'none'"), true);
  assert.equal(prodHttps.includes("upgrade-insecure-requests"), true);

  const devHttp = buildContentSecurityPolicy({ nonce: "dev-nonce", isDev: true, isHttps: false });
  assert.equal(devHttp.includes("script-src 'self' 'nonce-dev-nonce' 'strict-dynamic' 'unsafe-eval'"), true);
  assert.equal(devHttp.includes("connect-src 'self' ws: wss:"), true);
  assert.equal(devHttp.includes("upgrade-insecure-requests"), false);
});

test("getStaticSecurityHeaders includes all hardened static headers", () => {
  const headers = getStaticSecurityHeaders();
  const map = new Map(headers.map((entry) => [entry.key, entry.value]));

  assert.equal(map.get("X-Content-Type-Options"), "nosniff");
  assert.equal(map.get("X-Frame-Options"), "DENY");
  assert.equal(map.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.equal(
    map.get("Permissions-Policy"),
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), browsing-topics=()",
  );
  assert.equal(map.get("X-DNS-Prefetch-Control"), "off");
  assert.equal(map.get("X-Permitted-Cross-Domain-Policies"), "none");
  assert.equal(map.get("Cross-Origin-Opener-Policy"), "same-origin");
  assert.equal(map.get("Cross-Origin-Resource-Policy"), "same-origin");
  assert.equal(map.get("Strict-Transport-Security"), "max-age=63072000; includeSubDomains; preload");
});
