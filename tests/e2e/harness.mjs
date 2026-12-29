// Shared setup for the end-to-end suites: one production server per suite (run `npm run build`
// first), unique client IPs so the proxy's rate limiter never interferes, and the HTML pages
// listed in the sitemap.
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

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
    if (server.exitCode !== null || server.signalCode !== null) {
      throw new Error(`next start exited with ${server.exitCode ?? server.signalCode}\n${logs.join("")}`);
    }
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
      await new Promise((resolve) =>
        server.exitCode === null && server.signalCode === null ? server.once("exit", resolve) : resolve(),
      );
    },
  };
}

/** How long a page may stay open, in ms: several times what the longest test needs. */
const PAGE_LIMIT = 180_000;

/**
 * Chromium, for a suite. What runs in a page has no time limit of its own, and Chromium can lock a page up:
 * without a graphics card version 159 loses a drawing job on about one page in a thousand, of any build of the
 * site, and waits for it forever. A page that stays open too long is closed, so its test fails and the others go on.
 */
export async function launchBrowser(options) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, ...options });
  browser.on("context", (context) => {
    const reason = `The page was still open after ${PAGE_LIMIT / 1000} s: Chromium has locked it up, or the machine is very slow.`;
    const limit = setTimeout(() => context.close({ reason }).catch(() => {}), PAGE_LIMIT);
    context.once("close", () => clearTimeout(limit));
  });
  return browser;
}

export const DRAWER_TRIGGER = '[aria-label="開啟導覽選單"]';
export const ZOOM_TRIGGER = 'main button[aria-label^="放大檢視"]';
export const CARD_VIEWER_TRIGGER = 'main button[aria-label^="查看證書"], main button[aria-label^="查看證明"], main button[data-gallery-trigger]';
export const VIEWER_TRIGGER = `${ZOOM_TRIGGER}, ${CARD_VIEWER_TRIGGER}`;

/** Waits two animation frames so scroll anchoring, layout, and keyboard focus settle. */
export const nextPaint = (page) =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

/** Until the page is laid out whole: at first the sections below the first screen take a guessed height (app/opening.ts). */
export const laidOut = (page) => page.locator("html:not([data-opening])").waitFor();

/**
 * A loaded page in a context, and with a client IP, of its own. Below 768px wide it is a phone: touch, mobile
 * layout. `init` runs in it before the page's own scripts.
 */
export async function openPage(browser, url, { width, reducedMotion = "reduce", init, ...options }) {
  const phone = width < 768;
  const context = await browser.newContext({
    viewport: { width, height: phone ? 844 : 900 },
    hasTouch: phone,
    isMobile: phone,
    reducedMotion,
    extraHTTPHeaders: { "x-forwarded-for": nextClientIp() },
    ...options,
  });
  const page = await context.newPage();
  if (init) await page.addInitScript(init);
  // A new page is already blank. Some callers install routes before the real navigation.
  if (url === "about:blank") return page;
  await page.goto(url);
  await laidOut(page);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return page;
}

/** Runs `check` on every item, three at a time: more pages at once would starve each other of frames. */
export async function forEachOf(items, check) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (queue.length > 0) await check(queue.shift());
    }),
  );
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

/**
 * HTML without the marks that only say where a line may break: <wbr>, and the spans of
 * app/components/words.tsx. They cut a sentence up in the markup but not on the page, so a rule
 * reading the text around them would miss what it looks for.
 */
export function withoutBreakMarks(html) {
  const open = []; // for each open <span>, whether it is such a mark
  return html.replace(/<wbr\b[^>]*>|<(\/?)span\b([^>]*)>/g, (tag, closing, attributes) => {
    if (closing === undefined) return "";
    if (!closing) open.push(/\sclass="(?:whitespace-nowrap|text-words\b[^"]*)"/.test(attributes));
    return (closing ? open.pop() : open.at(-1)) ? "" : tag;
  });
}

/** Decodes common HTML character entities in a single safe pass (ampersand last). */
export function decodeEntities(value) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

/** Visible text of an HTML document: no scripts, styles or tags; entities decoded; spaces collapsed. */
export function visibleText(html) {
  return decodeEntities(
    withoutBreakMarks(html.replace(/<(script|style|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi, " "))
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}
