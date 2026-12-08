// Shared setup for the end-to-end suites: one production server per suite (run `npm run build`
// first), unique client IPs so the proxy's rate limiter never interferes, and the HTML pages
// listed in the sitemap.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";

const HOST = "127.0.0.1";

let ipCounter = 0;
/** A fresh documentation-range client IP (RFC 3849), so each caller gets its own rate-limit budget. */
export function nextClientIp() {
  ipCounter += 1;
  return `2001:db8::${process.pid.toString(16)}:${ipCounter.toString(16)}`;
}

export async function startServer(port, cwd = process.cwd()) {
  const baseUrl = `http://${HOST}:${port}`;
  const logs = [];
  const server = spawn(process.execPath, ["./node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", HOST], {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NODE_ENV: "production" },
  });
  server.stdout.on("data", (chunk) => logs.push(chunk.toString()));
  server.stderr.on("data", (chunk) => logs.push(chunk.toString()));

  const started = Date.now();
  for (;;) {
    if (server.exitCode !== null) throw new Error(`next start exited with ${server.exitCode}\n${logs.join("")}`);
    if (Date.now() - started > 30_000) throw new Error(`Timed out waiting for ${baseUrl}\n${logs.join("")}`);
    try {
      const response = await fetch(`${baseUrl}/robots.txt`, { headers: { "x-forwarded-for": "198.51.100.250" } });
      if (response.ok) break;
    } catch {
      // Not listening yet.
    }
    await delay(200);
  }

  return {
    baseUrl,
    logs,
    async stop() {
      server.kill("SIGTERM");
      await new Promise((resolve) => (server.exitCode === null ? server.once("exit", resolve) : resolve()));
    },
  };
}

/** Paths of the HTML pages listed in the sitemap, e.g. "/" and "/conference". */
export async function sitemapPaths(baseUrl) {
  const xml = await (await fetch(`${baseUrl}/sitemap.xml`, { headers: { "x-forwarded-for": nextClientIp() } })).text();
  return Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), ([, loc]) => new URL(loc).pathname);
}

export async function fetchText(baseUrl, path, init = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { "x-forwarded-for": nextClientIp(), ...(init.headers ?? {}) },
  });
  return { response, text: await response.text() };
}

/** Visible text of an HTML document: no scripts, styles or tags; entities decoded; spaces collapsed. */
export function visibleText(html) {
  return html
    .replace(/<(script|style|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Playwright is not a dependency of the site; the browser suite uses the copy installed on the machine. */
export function loadPlaywright() {
  const require = createRequire(import.meta.url);
  try {
    return require("playwright");
  } catch {
    throw new Error("The browser suite needs Playwright with Chromium: npm i -D playwright && npx playwright install chromium");
  }
}
