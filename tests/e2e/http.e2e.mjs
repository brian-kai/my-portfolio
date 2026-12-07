// HTTP semantics end to end (run `npm run build` first): whatever the method, the server never
// fails with a 5xx, and every method a 405 advertises in Allow is one the resource answers.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fetchText, nextClientIp, sitemapPaths, startServer } from "./harness.mjs";

const PORT = Number(process.env.E2E_HTTP_PORT ?? 3103);
const METHODS = ["GET", "HEAD", "OPTIONS", "POST", "PUT", "DELETE", "PATCH"];

let server;
let paths;

before(async () => {
  server = await startServer(PORT);
  const pages = await sitemapPaths(server.baseUrl);
  const { text: home } = await fetchText(server.baseUrl, "/");
  const files = Array.from(new Set(Array.from(home.matchAll(/href="(\/file\/[^"]+)"/g), ([, href]) => href))).slice(0, 2);
  // Not /_next/static: `next start` answers any method but GET and HEAD there with a 500 (a
  // framework bug the proxy cannot reach, since it skips static assets); in production the CDN
  // serves those files. See docs/INVARIANTS.md.
  const image = /src="(\/_next\/image\?[^"]+)"/.exec(home)?.[1]?.replace(/&amp;/g, "&");
  paths = [...pages, ...files, image, "/favicon.ico", "/robots.txt", "/sitemap.xml", "/opengraph-image", "/icon.svg", "/no-such-page", "/api", "/api/x", "/.env"].filter(Boolean);
});

after(async () => {
  await server?.stop();
});

const send = (method, path) => fetch(`${server.baseUrl}${path}`, { method, headers: { "x-forwarded-for": nextClientIp() } });

test("no method on any path makes the server fail, and every 405 tells the truth in Allow", async () => {
  for (const path of paths) {
    for (const method of METHODS) {
      const response = await send(method, path);
      await response.arrayBuffer();
      assert.ok(response.status < 500, `${method} ${path} answered ${response.status}`);
      if (response.status !== 405) continue;
      const allowed = (response.headers.get("allow") ?? "").split(",").map((name) => name.trim()).filter(Boolean);
      assert.ok(allowed.length > 0, `${method} ${path}: 405 without Allow`);
      for (const name of allowed) {
        const retry = await send(name, path);
        await retry.arrayBuffer();
        assert.ok(retry.status !== 405 && retry.status < 500, `${path}: Allow lists ${name}, which answers ${retry.status}`);
      }
    }
  }
});
