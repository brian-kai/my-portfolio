// Page-load benchmark in Chromium against a production server (`npm run build` first).
//
//   node bench/browser.mjs [--root <project dir>] [--against <project dir>] [--runs 5] [--port 3196]
//                          [--json <file>] [--vitals] [--phone] [--only /path]...
//
// Loads every page in the sitemap `runs` times in a fresh desktop context (no cache) and reports
// the medians of what the browser did on its main thread until the page was idle: time to first
// byte, DOMContentLoaded, load, script and layout time, JavaScript transferred and heap used.
//
// --against serves a second checkout (say, the commit before a change) on the next port and
// alternates the loads between the two, so both are measured on the same machine at the same
// time. Run apart, a few minutes of a busier machine can pass for a regression, or hide one.
//
// --vitals adds what a first visit transfers (JS, CSS, images, fonts, all of it; KiB), FCP, LCP, CLS, for
// how long the main thread was blocked (each task's time beyond 50 ms, also before the first paint, which
// is where Lighthouse's TBT starts), and INP over a short script of clicks and keys: the page's filters or
// tabs, and its first image viewer.
//
// --phone loads the pages on a phone with a processor a quarter as fast, over slow 4G: what Lighthouse
// simulates from a fast load, here slow in fact.
import { parseArgs } from "node:util";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { chromium } from "playwright";
import { VIEWER_TRIGGER, nextClientIp, sitemapPaths, startServer } from "../tests/e2e/harness.mjs";

const { values: options } = parseArgs({
  options: {
    root: { type: "string", default: process.cwd() },
    against: { type: "string" },
    runs: { type: "string", default: "5" },
    port: { type: "string", default: "3196" },
    json: { type: "string" },
    vitals: { type: "boolean" },
    phone: { type: "boolean" },
    only: { type: "string", multiple: true },
  },
});
const runs = Number(options.runs);
// The checkout compared against comes first, so every line and sum reads "against → root".
const roots = [options.against, options.root].filter(Boolean).map((root) => resolve(root));
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

// Inject only in the measurement context. No telemetry or analytics ship to the site.
const vitalsSource = options.vitals ? readFileSync(
  resolve(dirname(createRequire(import.meta.url).resolve("web-vitals")), "web-vitals.iife.js"), "utf8",
) : "";

async function measure(page) {
  const payload = () => page.evaluate(() => {
    const resources = [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")];
    const kib = entries => entries.reduce((total, r) => total + r.transferSize, 0) / 1024;
    return {
      total: kib(resources),
      js: kib(resources.filter(r => /\.js(\?|$)/.test(r.name))),
      css: kib(resources.filter(r => /\.css(\?|$)/.test(r.name))),
      images: kib(resources.filter(r => r.initiatorType === "img" || r.name.includes("/_next/image?"))),
      fonts: kib(resources.filter(r => r.name.includes(".woff2"))),
    };
  });
  // LCP as it is once the page is idle. Below, a script scrolls, and LCP, which ends with a reader's first
  // scroll, would go on to count the larger things further down.
  await page.waitForFunction(() => window.samples.LCP !== undefined);
  const { LCP } = await page.evaluate(() => window.samples);
  const initial = await payload();
  const blockedMs = await page.evaluate(() => window.longTasks.reduce((total, { duration }) => total + duration - 50, 0));
  await page.evaluate(() => Promise.all(Array.from(document.images, img => {
    img.loading = "eager";
    return img.decode();
  })));
  const full = await payload();
  // Half a second after what is clicked has come into view. Nobody clicks what is not there yet, and what the
  // page still had to paint would count as time the click took.
  const pause = () => page.waitForTimeout(500);
  const click = async (target) => {
    await target.scrollIntoViewIfNeeded();
    await pause();
    await target.click();
  };
  for (const chips of ["#experience button[aria-pressed]", "#skills button[aria-pressed]", '[role="tab"]']) {
    const chip = page.locator(chips).last();
    if (await chip.count()) await click(chip);
  }
  const viewer = page.locator(VIEWER_TRIGGER).first();
  if (await viewer.count()) {
    await click(viewer);
    // ResizeObserver replaces the provisional 100vw source after measuring the stage (an SVG has one source).
    await page.waitForFunction(() => {
      const img = document.querySelector('[role="dialog"] img');
      return img && !img.sizes.endsWith("vw") && img.complete && img.naturalWidth > 0;
    });
    await pause();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "detached" });
    // web-vitals schedules Event Timing processing at idle.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestIdleCallback(() => resolve()))));
    await page.waitForFunction(() => window.samples.INP !== undefined);
  }
  await page.waitForFunction(() => window.samples.CLS !== undefined);
  return { ...initial, allImages: full.images, blockedMs, ...await page.evaluate(() => window.samples), LCP };
}

async function load(browser, baseUrl, path) {
  const context = await browser.newContext(
    options.phone ? { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } },
  );
  try {
    const page = await context.newPage();
    if (options.vitals) await page.addInitScript({ content: vitalsSource + `
      performance.setResourceTimingBufferSize(2000);
      window.samples = {};
      window.longTasks = [];
      new PerformanceObserver(list => window.longTasks.push(...list.getEntries())).observe({ type: "longtask", buffered: true });
      for (const observer of [webVitals.onFCP, webVitals.onCLS, webVitals.onLCP, webVitals.onINP]) {
        observer(metric => window.samples[metric.name] = metric.value, { reportAllChanges: true });
      }
    ` });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    if (options.phone) {
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    let scriptBytes = 0;
    const pendingSizes = [];
    page.on("response", (response) => {
      if (response.request().resourceType() !== "script") return;
      pendingSizes.push(
        response.request().sizes()
          .then(({ responseBodySize }) => {
            const size = responseBodySize > 0 ? responseBodySize : Number(response.headers()["content-length"] ?? 0);
            scriptBytes += size;
          })
          .catch(() => {
            scriptBytes += Number(response.headers()["content-length"] ?? 0);
          }),
      );
    });
    // A fresh client IP per load, so the proxy's limiter never answers in place of the page.
    await page.setExtraHTTPHeaders({ "x-forwarded-for": nextClientIp() });
    await page.goto(`${baseUrl}${path}`, { waitUntil: "networkidle" });
    await Promise.all(pendingSizes);
    const timing = await page.evaluate(() => {
      const [nav] = performance.getEntriesByType("navigation");
      return { ttfb: nav.responseStart, domContentLoaded: nav.domContentLoadedEventEnd, load: nav.loadEventEnd };
    });
    const metrics = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
    return {
      ...timing,
      scriptKb: scriptBytes / 1024,
      ...(options.vitals ? await measure(page) : {}),
      scriptMs: metrics.ScriptDuration * 1000,
      layoutMs: (metrics.LayoutDuration + metrics.RecalcStyleDuration) * 1000,
      taskMs: metrics.TaskDuration * 1000,
      heapMb: metrics.JSHeapUsedSize / 2 ** 20,
    };
  } finally {
    await context.close();
  }
}

const describe = (result) =>
  `ttfb ${result.ttfb.toFixed(1).padStart(6)} ms  DCL ${result.domContentLoaded.toFixed(0).padStart(5)} ms  load ${result.load
    .toFixed(0)
    .padStart(5)} ms  script ${result.scriptMs.toFixed(1).padStart(6)} ms  layout ${result.layoutMs.toFixed(1).padStart(6)} ms  task ${result.taskMs
    .toFixed(0)
    .padStart(5)} ms  JS ${result.scriptKb.toFixed(0).padStart(4)} KB  heap ${result.heapMb.toFixed(1)} MB`;

const servers = [];
const results = roots.map(() => []);
let browser;
try {
  for (const [index, root] of roots.entries()) servers.push(await startServer(Number(options.port) + index, root));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const routes = await sitemapPaths(servers.at(-1).baseUrl);
  const unknown = options.only?.filter((path) => !routes.includes(path)) ?? [];
  if (unknown.length > 0) throw new Error(`Unknown page: ${unknown}`);
  for (const path of options.only ?? routes) {
    const samples = servers.map(() => []);
    for (let run = 0; run < runs; run++) {
      // Alternate which checkout loads first, so neither always follows the other.
      const order = run % 2 ? [...servers.keys()].reverse() : [...servers.keys()];
      for (const index of order) samples[index].push(await load(browser, servers[index].baseUrl, path));
    }
    for (const [index, list] of samples.entries()) {
      const result = { path };
      for (const key of Object.keys(list[0])) result[key] = median(list.map((sample) => sample[key]));
      results[index].push(result);
      const label = roots.length > 1 ? (index === 0 ? "against " : "root    ") : "";
      if (options.vitals) console.log(result);
      console.log(`${label}${path.padEnd(28)} ${describe(result)}`);
    }
  }
} finally {
  await browser?.close();
  await Promise.all(servers.map((server) => server.stop()));
}

if (roots.length > 1) {
  // Sums of the per-page medians: the main-thread work of loading every page once.
  const sum = (list, key) => list.reduce((total, result) => total + result[key], 0);
  for (const [key, name] of [["scriptMs", "script"], ["layoutMs", "layout"], ["taskMs", "task"]]) {
    const [before, after] = results.map((list) => sum(list, key));
    console.log(`all pages, ${name.padEnd(6)} ${before.toFixed(0).padStart(6)} ms → ${after.toFixed(0).padStart(6)} ms  (${(before / after).toFixed(2)}x)`);
  }
}
if (options.json) {
  const [root, against] = [...roots.keys()].reverse().map((index) => ({ root: roots[index], results: results[index] }));
  writeFileSync(options.json, JSON.stringify({ runs, ...root, ...(against ? { against } : {}) }, null, 2));
}
