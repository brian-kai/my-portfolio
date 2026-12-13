// Page-load benchmark in Chromium against a production server (`npm run build` first).
//
//   node bench/browser.mjs [--root <project dir>] [--against <project dir>] [--runs 5] [--port 3196]
//                          [--json <file>]
//
// Loads every page in the sitemap `runs` times in a fresh desktop context (no cache) and reports
// the medians of what the browser did on its main thread until the page was idle: time to first
// byte, DOMContentLoaded, load, script and layout time, JavaScript transferred and heap used.
//
// --against serves a second checkout (say, the commit before a change) on the next port and
// alternates the loads between the two, so both are measured on the same machine at the same
// time. Run apart, a few minutes of a busier machine can pass for a regression, or hide one.
import { parseArgs } from "node:util";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { nextClientIp, sitemapPaths, startServer } from "../tests/e2e/harness.mjs";

const { values: options } = parseArgs({
  options: {
    root: { type: "string", default: process.cwd() },
    against: { type: "string" },
    runs: { type: "string", default: "5" },
    port: { type: "string", default: "3196" },
    json: { type: "string" },
  },
});
const runs = Number(options.runs);
// The checkout compared against comes first, so every line and sum reads "against → root".
const roots = [options.against, options.root].filter(Boolean).map((root) => resolve(root));
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

async function load(browser, baseUrl, path) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    let scriptBytes = 0;
    page.on("response", async (response) => {
      if (response.request().resourceType() !== "script") return;
      const size = Number(response.headers()["content-length"] ?? 0) || (await response.body().catch(() => Buffer.alloc(0))).length;
      scriptBytes += size;
    });
    // A fresh client IP per load, so the proxy's limiter never answers in place of the page.
    await page.setExtraHTTPHeaders({ "x-forwarded-for": nextClientIp() });
    await page.goto(`${baseUrl}${path}`, { waitUntil: "networkidle" });
    const timing = await page.evaluate(() => {
      const [nav] = performance.getEntriesByType("navigation");
      return { ttfb: nav.responseStart, domContentLoaded: nav.domContentLoadedEventEnd, load: nav.loadEventEnd };
    });
    const metrics = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
    return {
      ...timing,
      scriptMs: metrics.ScriptDuration * 1000,
      layoutMs: (metrics.LayoutDuration + metrics.RecalcStyleDuration) * 1000,
      taskMs: metrics.TaskDuration * 1000,
      heapMb: metrics.JSHeapUsedSize / 2 ** 20,
      scriptKb: scriptBytes / 1024,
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
  for (const path of await sitemapPaths(servers.at(-1).baseUrl)) {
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
