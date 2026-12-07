// The proxy's decision table as properties over arbitrary requests: every request gets exactly one
// well-formed outcome, security checks take precedence, and only what Next.js can serve reaches it.
import assert from "node:assert/strict";
import test from "node:test";
import fc from "fast-check";
import { NextRequest } from "next/server";
import { proxy } from "../../proxy";
import { isApiPath, isBlockedProbePath } from "../../lib/security";

let clients = 0;
/** Each request gets its own client IP unless a test reuses one on purpose. */
const freshIp = () => `2001:db8:1::${(clients += 1).toString(16)}`;

// CONNECT, TRACE and TRACK cannot even be expressed as a fetch Request (Node's HTTP server
// handles them before any application code), so they are not generated.
const methodArb = fc
  .oneof(
    fc.constantFrom("GET", "HEAD", "OPTIONS", "POST", "PUT", "DELETE", "PATCH"),
    fc.mixedCase(fc.constantFrom("get", "head", "options", "post", "delete")),
    fc.stringMatching(/^[A-Z]{3,8}$/),
  )
  .filter((method) => !/^(connect|trace|track)$/i.test(method));
const pathArb = fc.oneof(
  fc.constantFrom("/", "/conference", "/icccm", "/file/Huang_Kai-Chun_Resume.pdf", "/robots.txt", "/opengraph-image", "/_next/image", "/no-such-page"),
  fc.constantFrom("/api", "/api/x", "/API/users", "/.env", "/.git/config", "/wp-login.php", "/%2eenv", "/admin", "/x.php"),
  fc.webPath().map((path) => path || "/"),
);
const internalHeader = fc.constantFrom("x-middleware-subrequest", "x-middleware-invoke", "x-invoke-path", "x-now-route-matches");
const scannerAgent = fc.constantFrom("sqlmap/1.7", "Nikto/2.5", "Mozilla/5.0 (compatible; Nuclei)", "masscan/1.3");
const browserAgent = fc.constantFrom(
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
);

function send(method: string, path: string, headers: Record<string, string> = {}) {
  const request = new NextRequest(`https://portfolio.test${path}`, {
    method,
    headers: { "x-forwarded-for": freshIp(), ...headers },
  });
  return proxy(request);
}

const passesThrough = (response: Response) => response.headers.get("x-middleware-next") === "1";

test("every request gets exactly one outcome, and blocked ones are never cached", () => {
  fc.assert(
    fc.property(methodArb, pathArb, fc.option(browserAgent), (method, path, agent) => {
      const response = send(method, path, agent ? { "user-agent": agent } : {});
      if (passesThrough(response)) {
        assert.equal(response.status, 200);
        return;
      }
      assert.ok([204, 403, 404, 405, 429].includes(response.status), `status ${response.status}`);
      assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    }),
    { numRuns: 1000 },
  );
});

test("only GET and HEAD reach Next.js, which has no handler for any other method", () => {
  fc.assert(
    fc.property(methodArb, pathArb, (method, path) => {
      const response = send(method, path);
      if (passesThrough(response)) assert.ok(["GET", "HEAD"].includes(method.toUpperCase()), `${method} ${path} reached Next.js`);
    }),
    { numRuns: 1000 },
  );
});

test("a 405 lists the allowed methods, and none of them is refused with 405 on the same path", () => {
  fc.assert(
    fc.property(methodArb, pathArb, (method, path) => {
      const response = send(method, path);
      if (response.status !== 405) return;
      const allowed = (response.headers.get("allow") ?? "").split(",").map((name) => name.trim()).filter(Boolean);
      assert.ok(allowed.length > 0, "405 without Allow");
      for (const name of allowed) assert.notEqual(send(name, path).status, 405, `Allow lists ${name}, which ${path} refuses`);
    }),
    { numRuns: 500 },
  );
});

test("internal headers and scanner user agents are refused before anything else, on any path and method", () => {
  fc.assert(
    fc.property(methodArb, pathArb, internalHeader, fc.option(scannerAgent), (method, path, header, agent) => {
      assert.equal(send(method, path, { [header]: "1", ...(agent ? { "user-agent": agent } : {}) }).status, 403);
    }),
  );
  fc.assert(
    fc.property(methodArb, pathArb, scannerAgent, (method, path, agent) => {
      assert.equal(send(method, path, { "user-agent": agent }).status, 403);
    }),
  );
});

test("probe paths and API paths never reach Next.js", () => {
  fc.assert(
    fc.property(methodArb, pathArb, (method, path) => {
      const response = send(method, path);
      const pathname = new URL(`https://portfolio.test${path}`).pathname;
      if (isBlockedProbePath(pathname) || isApiPath(pathname)) {
        assert.ok(!passesThrough(response), `${path} reached Next.js`);
        assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
      }
    }),
    { numRuns: 1000 },
  );
});

test("a page request carries a fresh nonce, the same one in the CSP it gets and the one it renders with", () => {
  const nonces = new Set<string>();
  fc.assert(
    fc.property(fc.constantFrom("/", "/conference", "/no-such-page"), fc.constantFrom("GET", "HEAD"), (path, method) => {
      const response = send(method, path);
      assert.ok(passesThrough(response));
      const nonce = response.headers.get("x-middleware-request-x-nonce") ?? "";
      assert.match(nonce, /^[A-Za-z0-9+/]+={0,2}$/, "the nonce is base64");
      assert.ok(!nonces.has(nonce), "a nonce was reused");
      nonces.add(nonce);
      const csp = response.headers.get("content-security-policy") ?? "";
      assert.equal(response.headers.get("x-middleware-request-content-security-policy"), csp);
      assert.ok(csp.includes(`'nonce-${nonce}'`), "the CSP does not carry the request's nonce");
    }),
    { numRuns: 500 },
  );
});

test("one client is served exactly its page budget per window, then told when to retry", () => {
  fc.assert(
    fc.property(fc.constantFrom("/", "/conference"), (path) => {
      const ip = freshIp();
      const request = () => proxy(new NextRequest(`https://portfolio.test${path}`, { headers: { "x-forwarded-for": ip } }));
      let served = 0;
      let response = request();
      while (passesThrough(response)) {
        served += 1;
        assert.equal(response.headers.get("x-ratelimit-remaining"), String(Number(response.headers.get("x-ratelimit-limit")) - served));
        response = request();
      }
      assert.equal(response.status, 429);
      assert.equal(served, Number(response.headers.get("x-ratelimit-limit")));
      const retryAfter = Number(response.headers.get("retry-after"));
      assert.ok(Number.isInteger(retryAfter) && retryAfter >= 1 && retryAfter <= 60, `Retry-After ${retryAfter}`);
      assert.equal(response.headers.get("x-ratelimit-remaining"), "0");
    }),
    { numRuns: 10 },
  );
});

test("the client router's requests (navigations and prefetches) never use up a reader's page budget", () => {
  // Next.js strips its router headers (rsc, next-router-prefetch, ...) before the proxy runs;
  // next-url is what is left to tell a router request from a document request.
  fc.assert(
    fc.property(fc.array(fc.boolean(), { minLength: 1, maxLength: 400, size: "max" }), (isRouterRequest) => {
      const ip = freshIp();
      const budget = Number(send("GET", "/", {}).headers.get("x-ratelimit-limit"));
      let documents = 0;
      for (const router of isRouterRequest) {
        const headers: Record<string, string> = { "x-forwarded-for": ip, ...(router ? { "next-url": "/" } : {}) };
        const response = proxy(new NextRequest("https://portfolio.test/conference", { headers }));
        if (router) continue;
        documents += 1;
        if (documents <= budget) assert.ok(passesThrough(response), `page ${documents} refused after ${isRouterRequest.filter(Boolean).length} router requests`);
      }
    }),
    { numRuns: 200 },
  );
});

test("images are served without the proxy: they need no CSP and cannot use up a reader's budget", async () => {
  const { config } = await import("../../proxy");
  const runs = (path: string) => config.matcher.some((pattern) => new RegExp(`^${pattern}$`).test(path));
  for (const path of ["/_next/image", "/_next/static/chunks/app.js", "/favicon.ico"]) assert.ok(!runs(path), `the proxy runs on ${path}`);
  for (const path of ["/", "/conference", "/api/x", "/.env", "/file/resume.pdf", "/opengraph-image"]) assert.ok(runs(path), `the proxy skips ${path}`);
});
