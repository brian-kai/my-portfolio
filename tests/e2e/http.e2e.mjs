// HTTP semantics end to end (run `npm run build` first): whatever the method, the server never
// fails with a 5xx, and every method a 405 advertises in Allow is one the resource answers.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fetchText, nextClientIp, sitemapPaths, startServer } from "./harness.mjs";

const PORT = Number(process.env.E2E_HTTP_PORT ?? process.env.E2E_PORT ?? 3103);
const NEGATIVE_PATHS = ["/no-such-page", "/api", "/api/x", "/.env"];
const METHODS = ["GET", "HEAD", "OPTIONS", "POST", "PUT", "DELETE", "PATCH"];

let server;
let paths, home, homeHeaders;

before(async () => {
  server = await startServer(PORT);
  const pages = await sitemapPaths(server.baseUrl);
  const { response, text } = await fetchText(server.baseUrl, "/");
  home = text;
  homeHeaders = response.headers;
  const files = Array.from(new Set(Array.from(home.matchAll(/href="(\/file\/[^"]+)"/g), ([, href]) => href))).slice(0, 2);
  // Not /_next/static: `next start` answers any method but GET and HEAD there with a 500 (a
  // framework bug the proxy cannot reach, since it skips static assets); in production the CDN
  // serves those files. See docs/INVARIANTS.md.
  const image = /src="(\/_next\/image\?[^"]+)"/.exec(home)?.[1]?.replace(/&amp;/g, "&");
  paths = [
    ...pages, ...files, image, "/favicon.ico", "/robots.txt", "/sitemap.xml",
    "/opengraph-image", "/twitter-image", "/.well-known/security.txt", "/icon.svg", ...NEGATIVE_PATHS,
  ].filter(Boolean);
});

after(async () => {
  await server?.stop();
});

const send = (method, path) => fetch(`${server.baseUrl}${path}`, { method, headers: { "x-forwarded-for": nextClientIp() } });

test("no method on any path makes the server fail, and every 405 tells the truth in Allow", async () => {
  for (const path of paths) {
    const statuses = new Map();
    const advertised = new Set();
    for (const method of METHODS) {
      const response = await send(method, path);
      await response.arrayBuffer();
      statuses.set(method, response.status);
      assert.ok(response.status < 500, `${method} ${path} answered ${response.status}`);
      if (response.status !== 405) continue;
      const allowed = (response.headers.get("allow") ?? "").split(",").map(name => name.trim()).filter(Boolean);
      assert.ok(allowed.length > 0, `${method} ${path}: 405 without Allow`);
      for (const name of allowed) advertised.add(name);
    }
    if (!NEGATIVE_PATHS.includes(path)) assert.equal(statuses.get("GET"), 200, path);
    if (path === "/") {
      for (const method of ["POST", "PUT", "DELETE", "PATCH"]) assert.equal(statuses.get(method), 405, method);
    }
    // Each method on this path was already exercised, including those in Allow.
    for (const name of advertised) {
      assert.ok(statuses.has(name), `${path}: unexpected method ${name} in Allow`);
      assert.notEqual(statuses.get(name), 405, `${path}: Allow lists ${name}, which answers 405`);
    }
  }
});

test("the homepage serves its fonts locally", async () => {
  const sheets = new Set(Array.from(home.matchAll(/href="(\/_next\/static\/[^"]+\.css[^"]*)"/g), ([, path]) => path));
  assert.ok(sheets.size > 0);
  let noto;
  const styles = [];
  for (const path of sheets) {
    const { response, text } = await fetchText(server.baseUrl, path);
    assert.equal(response.status, 200, path);
    styles.push(text);
    const file = /font-family:[^;}]*Noto[_ ]Sans[_ ]TC[^;}]*[;}][^}]*?url\(['"]?([^)'"]+\.woff2)/i.exec(text)?.[1];
    if (file) noto = new URL(file, server.baseUrl + path);
  }
  const css = styles.join("\n");
  assert.doesNotMatch(home + css, /fonts\.(googleapis|gstatic)\.com/);
  for (const name of ["geist-sans", "geist-mono", "noto-sans-tc"]) assert.ok(css.includes(`--font-${name}`), name);
  assert.ok(noto, "missing Noto Sans TC font");
  assert.equal(noto.origin, server.baseUrl);
  assert.match(noto.pathname, /^\/_next\/static\/media\//);
  const font = await send("GET", noto.pathname);
  assert.equal(font.status, 200);
  await font.arrayBuffer();
});

test("production responses enforce security headers and issue distinct CSP nonces", async () => {
  const headers = homeHeaders;
  assert.equal(headers.get("x-powered-by"), null);
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  for (const feature of ["camera", "microphone", "geolocation"]) {
    assert.ok(headers.get("permissions-policy")?.includes(`${feature}=()`), feature);
  }
  assert.ok(headers.get("strict-transport-security"));
  assert.equal(headers.get("cross-origin-opener-policy"), "same-origin");

  const policy = headers.get("content-security-policy") ?? "";
  for (const rule of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'"]) assert.ok(policy.includes(rule), rule);
  const scripts = /script-src ([^;]+)/.exec(policy)?.[1] ?? "";
  assert.match(scripts, /'strict-dynamic'/);
  assert.doesNotMatch(scripts, /'unsafe-(eval|inline)'/);
  const nonce = value => /'nonce-([^']+)'/.exec(value)?.[1];
  const next = (await fetchText(server.baseUrl, "/")).response.headers.get("content-security-policy");
  assert.ok(nonce(scripts) && nonce(next));
  assert.notEqual(nonce(scripts), nonce(next));
});

test("the production proxy rejects probes, spoofed headers and scanners while allowing crawlers", async () => {
  for (const [method, path, status] of [["GET", "/api/users", 404], ["GET", "/api", 404], ["POST", "/api/secret", 405]]) {
    const response = await send(method, path);
    assert.equal(response.status, status, path);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.match(response.headers.get("x-robots-tag") ?? "", /noindex/);
  }
  for (const path of ["/.env", "/.git/config", "/wp-admin", "/wp-login.php", "/phpinfo.php", "/xmlrpc.php"]) {
    const response = await send("GET", path);
    assert.equal(response.status, 403, path);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  for (const headers of [{ "x-middleware-subrequest": "proxy" }, { "user-agent": "sqlmap/1.8" }, { "user-agent": "Nikto/2.5" }]) {
    assert.equal((await fetchText(server.baseUrl, "/", { headers })).response.status, 403);
  }
  const headers = { "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" };
  assert.equal((await fetchText(server.baseUrl, "/", { headers })).response.status, 200);
});

test("only the client that exhausted its probe budget gets 429", async () => {
  const headers = { "x-forwarded-for": nextClientIp() };
  for (let i = 0; i < 15; i++) {
    assert.equal((await fetchText(server.baseUrl, "/api/probe", { headers })).response.status, 404);
  }
  const { response } = await fetchText(server.baseUrl, "/api/probe", { headers });
  assert.equal(response.status, 429);
  assert.ok(response.headers.get("retry-after"));
  assert.equal((await fetchText(server.baseUrl, "/api/probe")).response.status, 404);
});
