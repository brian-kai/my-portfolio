import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const HOST = "127.0.0.1";
const PORT = Number(process.env.E2E_PORT || 3099);
const BASE_URL = `http://${HOST}:${PORT}`;
// Any harvestable `local@domain.tld` address. A masked address such as `a***@domain.tld` does not match.
const EMAIL_ADDRESS_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/;

function extractNonce(csp) {
  const match = csp.match(/'nonce-([^']+)'/);
  return match ? match[1] : null;
}

function extractDirective(csp, directiveName) {
  return (
    csp
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${directiveName} `)) ?? ""
  );
}

async function waitForServer(child, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (child.exitCode !== null) {
      throw new Error(`Next.js server exited prematurely with code ${child.exitCode}`);
    }
    try {
      const response = await fetch(`${BASE_URL}/robots.txt`, {
        headers: { "x-forwarded-for": "198.51.100.1" },
      });
      if (response.status === 200) {
        return;
      }
    } catch {
      // Server not listening yet.
    }
    await delay(250);
  }
  throw new Error(`Timed out waiting for Next.js server on ${BASE_URL}`);
}

async function runTests() {
  const logs = [];
  const server = spawn(
    process.execPath,
    ["./node_modules/next/dist/bin/next", "start", "-p", String(PORT), "-H", HOST],
    {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NODE_ENV: "production" },
    },
  );

  server.stdout.on("data", (chunk) => logs.push(chunk.toString()));
  server.stderr.on("data", (chunk) => logs.push(chunk.toString()));

  try {
    await waitForServer(server);

    // 1. Valid routes return 200 OK
    const validRoutes = [
      "/",
      "/conference",
      "/database-design-tutoring",
      "/honor-student",
      "/icccm",
      "/intent-qa-system",
      "/llama-marketing-system",
      "/marketing-automation",
      "/student-association",
      "/sitemap.xml",
      "/robots.txt",
      "/.well-known/security.txt",
      "/opengraph-image",
      "/twitter-image",
    ];

    for (const route of validRoutes) {
      const res = await fetch(`${BASE_URL}${route}`, {
        headers: { "x-forwarded-for": "198.51.100.10" },
      });
      assert.equal(res.status, 200, `Expected 200 for ${route}, got ${res.status}`);
    }
    console.log(`✓ Valid routes (${validRoutes.length}) all return 200 OK`);

    // 2. IVE completely removed
    const iveRes = await fetch(`${BASE_URL}/ive`, {
      headers: { "x-forwarded-for": "198.51.100.11" },
    });
    assert.equal(iveRes.status, 404, "Expected /ive to return 404");

    const sitemapXml = await (
      await fetch(`${BASE_URL}/sitemap.xml`, {
        headers: { "x-forwarded-for": "198.51.100.11" },
      })
    ).text();
    assert.equal(sitemapXml.includes("/ive"), false, "Expected /sitemap.xml not to contain /ive");

    // 3. Home HTML: no /ive, no IVE K-pop, no raw harvestable email, and security headers + CSP nonces
    const homeRes1 = await fetch(`${BASE_URL}/`, {
      headers: { "x-forwarded-for": "198.51.100.12" },
    });
    assert.equal(homeRes1.status, 200);
    const homeHtml = await homeRes1.text();

    assert.equal(homeHtml.includes("/ive"), false, "Expected home HTML not to contain /ive");
    assert.equal(homeHtml.includes("IVE K-pop"), false, "Expected home HTML not to contain IVE K-pop");
    const leakedAddress = homeHtml.match(EMAIL_ADDRESS_PATTERN);
    assert.equal(leakedAddress, null, `Expected raw SSR HTML not to leak an email address (${leakedAddress?.[0]})`);
    assert.equal(/mailto:/i.test(homeHtml), false, "Expected raw SSR HTML not to contain a mailto: link");
    assert.equal(
      homeHtml.includes("fonts.googleapis.com"),
      false,
      "Expected home HTML not to request external fonts.googleapis.com",
    );
    assert.equal(
      homeHtml.includes("fonts.gstatic.com"),
      false,
      "Expected home HTML not to request external fonts.gstatic.com",
    );
    console.log("✓ IVE removal and SSR email anti-scraping verified");

    // 3b. Self-hosted frontend fonts (Geist + Geist Mono + Noto Sans TC)
    const stylesheetMatches = Array.from(
      homeHtml.matchAll(/href="(\/_next\/static\/[^"]+\.css[^"]*)"/g),
      (match) => match[1],
    );
    assert.ok(stylesheetMatches.length > 0, "Expected at least one compiled Next.js stylesheet link in home HTML");

    const cssFiles = [];
    for (const cssPath of stylesheetMatches) {
      const cssRes = await fetch(`${BASE_URL}${cssPath}`, {
        headers: { "x-forwarded-for": "198.51.100.12" },
      });
      assert.equal(cssRes.status, 200, `Expected 200 for stylesheet ${cssPath}`);
      cssFiles.push({ cssPath, cssText: await cssRes.text() });
    }
    const combinedCss = cssFiles.map((entry) => entry.cssText).join("\n");

    assert.equal(
      combinedCss.includes("fonts.googleapis.com") || combinedCss.includes("fonts.gstatic.com"),
      false,
      "Compiled CSS must self-host all fonts without referencing Google Fonts hosts",
    );
    assert.match(combinedCss, /--font-geist-sans/i, "Expected --font-geist-sans CSS variable in stylesheet");
    assert.match(combinedCss, /--font-geist-mono/i, "Expected --font-geist-mono CSS variable in stylesheet");
    assert.match(combinedCss, /--font-noto-sans-tc/i, "Expected --font-noto-sans-tc CSS variable in stylesheet");
    assert.match(combinedCss, /Geist/i, "Expected Geist @font-face rule in stylesheet");
    assert.match(combinedCss, /Noto[_ ]Sans[_ ]TC/i, "Expected Noto Sans TC @font-face rule in stylesheet");

    let resolvedNotoWoffUrl = null;
    for (const { cssPath, cssText } of cssFiles) {
      const notoWoffMatch = cssText.match(
        /font-family:[^;}]*Noto[_ ]Sans[_ ]TC[^;}]*[;}][^}]*?url\((['"]?)([^)'"]+\.woff2)\1\)/i,
      );
      if (notoWoffMatch?.[2]) {
        resolvedNotoWoffUrl = new URL(notoWoffMatch[2], `${BASE_URL}${cssPath}`);
        break;
      }
    }

    assert.ok(resolvedNotoWoffUrl, "Expected self-hosted .woff2 URL for Noto Sans TC in stylesheet");
    assert.equal(resolvedNotoWoffUrl.origin, BASE_URL, "Expected self-hosted font URL to share site origin");
    assert.ok(
      resolvedNotoWoffUrl.pathname.startsWith("/_next/static/media/"),
      `Expected Noto Sans TC font under /_next/static/media/, got ${resolvedNotoWoffUrl.pathname}`,
    );

    const fontRes = await fetch(resolvedNotoWoffUrl.href, {
      headers: { "x-forwarded-for": "198.51.100.12" },
    });
    assert.equal(fontRes.status, 200, `Expected 200 for self-hosted Noto Sans TC font ${resolvedNotoWoffUrl.pathname}`);
    console.log("✓ Self-hosted frontend fonts (Geist, Geist Mono, Noto Sans TC) verified");

    // Security headers
    assert.equal(homeRes1.headers.get("x-powered-by"), null, "Expected x-powered-by header to be absent");
    assert.equal(homeRes1.headers.get("x-frame-options"), "DENY");
    assert.equal(homeRes1.headers.get("x-content-type-options"), "nosniff");
    assert.equal(homeRes1.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    const permissionsPolicy = homeRes1.headers.get("permissions-policy") ?? "";
    assert.equal(permissionsPolicy.includes("camera=()"), true);
    assert.equal(permissionsPolicy.includes("microphone=()"), true);
    assert.equal(permissionsPolicy.includes("geolocation=()"), true);
    assert.ok(homeRes1.headers.get("strict-transport-security"), "Expected HSTS header");
    assert.equal(homeRes1.headers.get("cross-origin-opener-policy"), "same-origin");

    const csp1 = homeRes1.headers.get("content-security-policy") ?? "";
    assert.ok(csp1.includes("nonce-"), "Expected CSP to contain nonce-");
    assert.ok(csp1.includes("'strict-dynamic'"), "Expected CSP to contain 'strict-dynamic'");
    assert.ok(csp1.includes("frame-ancestors 'none'"), "Expected CSP to contain frame-ancestors 'none'");
    assert.ok(csp1.includes("object-src 'none'"), "Expected CSP to contain object-src 'none'");
    assert.ok(csp1.includes("base-uri 'self'"), "Expected CSP to contain base-uri 'self'");
    const scriptSrc = extractDirective(csp1, "script-src");
    assert.equal(scriptSrc.includes("'unsafe-eval'"), false, "Production script-src must not include unsafe-eval");
    assert.equal(scriptSrc.includes("'unsafe-inline'"), false, "Production script-src must not include unsafe-inline");

    const homeRes2 = await fetch(`${BASE_URL}/`, {
      headers: { "x-forwarded-for": "198.51.100.13" },
    });
    const csp2 = homeRes2.headers.get("content-security-policy") ?? "";
    const nonce1 = extractNonce(csp1);
    const nonce2 = extractNonce(csp2);
    assert.ok(nonce1 && nonce2 && nonce1 !== nonce2, "Expected distinct CSP nonces across requests");
    console.log("✓ Security headers and per-request CSP nonces verified");

    // 4. API & probe path defense
    const apiCases = [
      { method: "GET", path: "/api/users", expectedStatus: 404 },
      { method: "GET", path: "/api", expectedStatus: 404 },
      { method: "POST", path: "/api/secret", expectedStatus: 405 },
    ];
    for (const testCase of apiCases) {
      const res = await fetch(`${BASE_URL}${testCase.path}`, {
        method: testCase.method,
        headers: { "x-forwarded-for": "198.51.100.20" },
      });
      assert.equal(
        res.status,
        testCase.expectedStatus,
        `Expected ${testCase.expectedStatus} for ${testCase.method} ${testCase.path}, got ${res.status}`,
      );
      assert.equal(res.headers.get("cache-control"), "no-store");
      assert.ok((res.headers.get("x-robots-tag") ?? "").includes("noindex"));
    }

    const probePaths = [
      "/.env",
      "/.git/config",
      "/wp-admin",
      "/wp-login.php",
      "/phpinfo.php",
      "/xmlrpc.php",
    ];
    for (const probePath of probePaths) {
      const res = await fetch(`${BASE_URL}${probePath}`, {
        headers: { "x-forwarded-for": "198.51.100.21" },
      });
      assert.equal(res.status, 403, `Expected 403 for probe ${probePath}, got ${res.status}`);
      assert.equal(res.headers.get("cache-control"), "no-store");
    }

    // Disallowed HTTP methods on regular routes
    for (const method of ["POST", "PUT", "DELETE", "PATCH"]) {
      const res = await fetch(`${BASE_URL}/`, {
        method,
        headers: { "x-forwarded-for": "198.51.100.22" },
      });
      assert.equal(res.status, 405, `Expected 405 for ${method} /, got ${res.status}`);
      assert.ok(res.headers.get("allow"), `Expected Allow header for ${method} /`);
    }

    // Spoofed internal header bypass defense
    const spoofedRes = await fetch(`${BASE_URL}/`, {
      headers: {
        "x-forwarded-for": "198.51.100.23",
        "x-middleware-subrequest": "proxy",
      },
    });
    assert.equal(spoofedRes.status, 403, "Expected spoofed internal header to return 403");

    // Scanner UA blocking vs legitimate crawlers
    for (const ua of ["sqlmap/1.8", "Nikto/2.5"]) {
      const res = await fetch(`${BASE_URL}/`, {
        headers: {
          "x-forwarded-for": "198.51.100.24",
          "user-agent": ua,
        },
      });
      assert.equal(res.status, 403, `Expected scanner UA "${ua}" to return 403`);
    }

    const googlebotRes = await fetch(`${BASE_URL}/`, {
      headers: {
        "x-forwarded-for": "198.51.100.25",
        "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)",
      },
    });
    assert.equal(googlebotRes.status, 200, "Expected Googlebot UA to return 200");

    // Rate limiting isolation across IPs
    let hit429 = false;
    for (let i = 0; i < 20; i += 1) {
      const res = await fetch(`${BASE_URL}/api/probe`, {
        headers: { "x-forwarded-for": "203.0.113.42" },
      });
      if (res.status === 429) {
        assert.ok(res.headers.get("retry-after"), "Expected Retry-After header on 429 response");
        hit429 = true;
        break;
      }
    }
    assert.equal(hit429, true, "Expected 20 rapid /api/probe requests to trigger 429 rate limiting");

    const isolatedRes = await fetch(`${BASE_URL}/`, {
      headers: { "x-forwarded-for": "203.0.113.99" },
    });
    assert.equal(isolatedRes.status, 200, "Expected separate client IP not to be rate-limited");
    console.log("✓ Attack defense, API blocking, scanner UA blocking, and rate limiting verified");

    // 5. Assets
    const pdfRes = await fetch(`${BASE_URL}/file/Huang_Kai-Chun_Resume.pdf`, {
      headers: { "x-forwarded-for": "198.51.100.30" },
    });
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get("x-content-type-options"), "nosniff");
    console.log("✓ PDF asset serving & nosniff header verified");

    // 6. Full-site UI/UX DOM structure, breadcrumbs, and internal link integrity
    const htmlPages = [
      "/",
      "/conference",
      "/database-design-tutoring",
      "/honor-student",
      "/icccm",
      "/intent-qa-system",
      "/llama-marketing-system",
      "/marketing-automation",
      "/student-association",
    ];
    const discoveredInternalPaths = new Set();

    for (const route of htmlPages) {
      const res = await fetch(`${BASE_URL}${route}`, {
        headers: { "x-forwarded-for": "198.51.100.40" },
      });
      assert.equal(res.status, 200, `Expected 200 for page ${route}, got ${res.status}`);
      const html = await res.text();

      const h1Matches = html.match(/<h1\b/gi) ?? [];
      assert.equal(h1Matches.length, 1, `Expected exactly 1 <h1> on ${route}, found ${h1Matches.length}`);
      assert.equal(
        html.includes("頁面載入時發生錯誤"),
        false,
        `Unexpected error boundary text rendered on ${route}`,
      );
      assert.equal(
        /bg-\[size:(?:64|80)px_(?:64|80)px\]/.test(html),
        false,
        `Expected legacy grid-line background class to be removed on ${route}`,
      );
      assert.equal(
        /\b(?:text|border|bg)-violet-\d+/.test(html),
        false,
        `Expected no violet/purple accents on dark background on ${route}`,
      );

      if (route !== "/") {
        assert.equal(
          html.includes('aria-label="Breadcrumb"'),
          true,
          `Expected Breadcrumb nav (aria-label="Breadcrumb") on subpage ${route}`,
        );
      } else {
        assert.equal(
          html.includes("bg-clip-text"),
          false,
          "Expected no gradient text fill (bg-clip-text) on homepage hero",
        );
      }

      for (const match of html.matchAll(/\bhref="([^"]+)"/g)) {
        const rawHref = match[1];
        if (!rawHref.startsWith("/") || rawHref.startsWith("//") || rawHref.startsWith("/_next/")) {
          continue;
        }
        const pathname = rawHref.split("#")[0] || "/";
        discoveredInternalPaths.add(pathname);
      }
    }

    for (const internalPath of discoveredInternalPaths) {
      const res = await fetch(`${BASE_URL}${internalPath}`, {
        method: "HEAD",
        headers: { "x-forwarded-for": "198.51.100.41" },
      });
      assert.equal(
        res.status,
        200,
        `Expected internal href ${internalPath} to resolve with 200 OK, got ${res.status}`,
      );
    }
    console.log(
      `✓ Full-site UI/UX integrity (${htmlPages.length} pages, ${discoveredInternalPaths.size} unique internal links) verified`,
    );

    console.log("\nAll E2E and security assertions passed!");
  } catch (error) {
    console.error("\nE2E server logs:\n", logs.join(""));
    throw error;
  } finally {
    if (server.exitCode === null) {
      server.kill("SIGTERM");
      const deadline = Date.now() + 5_000;
      while (server.exitCode === null && Date.now() < deadline) {
        await delay(100);
      }
      if (server.exitCode === null) {
        server.kill("SIGKILL");
      }
    }
  }
}

runTests().catch((error) => {
  console.error(error);
  process.exit(1);
});
