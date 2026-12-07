// Page-load benchmark in Chromium against a production server (`npm run build` first).
//
//   node bench/browser.mjs [--root <project dir>] [--runs 5] [--port 3196] [--json <file>]
//
// Loads every page in the sitemap `runs` times in a fresh desktop context (no cache) and reports
// the medians of what the browser did on its main thread until the page was idle: time to first
// byte, DOMContentLoaded, load, script and layout time, JavaScript transferred and heap used.
import { parseArgs } from "node:util";
import { writeFileSync } from "node:fs";
import { loadPlaywright, sitemapPaths, startServer } from "../tests/e2e/harness.mjs";

const { values: options } = parseArgs({
  options: {
    root: { type: "string", default: process.cwd() },
    runs: { type: "string", default: "5" },
    port: { type: "string", default: "3196" },
    json: { type: "string" },
  },
});
const runs = Number(options.runs);
process.chdir(options.root);
const { chromium } = loadPlaywright();
const server = await startServer(Number(options.port));
const browser = await chromium.launch();
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const results = [];
try {
  for (const path of await sitemapPaths(server.baseUrl)) {
    const samples = [];
    for (let run = 0; run < runs; run++) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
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
      await page.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${(results.length * runs + run) % 250}` });
      await page.goto(`${server.baseUrl}${path}`, { waitUntil: "networkidle" });
      const timing = await page.evaluate(() => {
        const [nav] = performance.getEntriesByType("navigation");
        return { ttfb: nav.responseStart, domContentLoaded: nav.domContentLoadedEventEnd, load: nav.loadEventEnd };
      });
      const metrics = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
      samples.push({
        ...timing,
        scriptMs: metrics.ScriptDuration * 1000,
        layoutMs: (metrics.LayoutDuration + metrics.RecalcStyleDuration) * 1000,
        taskMs: metrics.TaskDuration * 1000,
        heapMb: metrics.JSHeapUsedSize / 2 ** 20,
        scriptKb: scriptBytes / 1024,
      });
      await context.close();
    }
    const result = { path };
    for (const key of Object.keys(samples[0])) result[key] = median(samples.map((sample) => sample[key]));
    results.push(result);
    console.log(
      `${path.padEnd(28)} ttfb ${result.ttfb.toFixed(1).padStart(6)} ms  DCL ${result.domContentLoaded.toFixed(0).padStart(5)} ms  load ${result.load
        .toFixed(0)
        .padStart(5)} ms  script ${result.scriptMs.toFixed(1).padStart(6)} ms  layout ${result.layoutMs.toFixed(1).padStart(6)} ms  task ${result.taskMs
        .toFixed(0)
        .padStart(5)} ms  JS ${result.scriptKb.toFixed(0).padStart(4)} KB  heap ${result.heapMb.toFixed(1)} MB`,
    );
  }
} finally {
  await browser.close();
  await server.stop();
}
if (options.json) writeFileSync(options.json, JSON.stringify({ runs, results }, null, 2));
