// Lighthouse scores and lab vitals of the main pages on a production server (`npm run build` first).
//
//   node bench/lighthouse.mjs [--root <project dir>] [--against <project dir>] [--runs 3]
//                             [--preset mobile|desktop] [--only /path]... [--port 3198] [--json <file>]
//
// Set CHROME_PATH to use a Chrome that is not on the usual paths. As in bench/browser.mjs, --against
// alternates the runs with those of a second checkout, so both see the same machine at the same time.
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs, promisify } from "node:util";
import { nextClientIp, startServer } from "../tests/e2e/harness.mjs";

const LIGHTHOUSE = "lighthouse@13.8.0";
const { values: options } = parseArgs({
  options: {
    root: { type: "string", default: process.cwd() },
    against: { type: "string" },
    runs: { type: "string", default: "3" },
    preset: { type: "string", default: "mobile" },
    only: { type: "string", multiple: true, default: ["/", "/conference", "/llama-marketing-system"] },
    port: { type: "string", default: "3198" },
    json: { type: "string" },
  },
});
const roots = [options.against, options.root].filter(Boolean).map((root) => resolve(root));
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/** One report. Chrome sometimes records a trace that Lighthouse cannot read; it asks for another run then. */
async function report(url, attempts = 3) {
  const run = promisify(execFile)(
    "npx",
    [
      "--yes", LIGHTHOUSE, url, "--quiet", "--output=json",
      "--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage",
      "--only-categories=performance,accessibility,best-practices,seo",
      // A new client each time, so the proxy's rate limiter never answers in place of a page.
      `--extra-headers=${JSON.stringify({ "x-forwarded-for": nextClientIp() })}`,
      ...(options.preset === "desktop" ? ["--preset=desktop"] : []),
    ],
    { maxBuffer: 2 ** 26 },
  );
  try {
    return JSON.parse((await run).stdout);
  } catch (error) {
    if (attempts > 1 && /Please run Lighthouse again/.test(error.stderr)) return report(url, attempts - 1);
    throw error;
  }
}

async function audit(url) {
  const { categories, audits } = await report(url);
  const scores = Object.fromEntries(
    Object.entries(categories).map(([name, { score }]) => {
      if (typeof score !== "number") throw new Error(`Lighthouse returned ${score} score for ${name} on ${url}`);
      return [name, Math.round(score * 100)];
    }),
  );
  const time = (name) => Math.round(audits[name].numericValue);
  return {
    ...scores,
    fcp: time("first-contentful-paint"),
    lcp: time("largest-contentful-paint"),
    tbt: time("total-blocking-time"),
    speedIndex: time("speed-index"),
    cls: Number(audits["cumulative-layout-shift"].numericValue.toFixed(4)),
    totalKib: Math.round(audits["total-byte-weight"].numericValue / 1024),
  };
}

const servers = [];
const results = roots.map((root) => ({ root, pages: {} }));
try {
  for (const [index, root] of roots.entries()) servers.push(await startServer(Number(options.port) + index, root));
  for (const path of options.only) {
    const samples = servers.map(() => []);
    for (let run = 0; run < Number(options.runs); run += 1) {
      const order = run % 2 ? [...servers.keys()].reverse() : [...servers.keys()];
      for (const index of order) samples[index].push(await audit(servers[index].baseUrl + path));
    }
    for (const [index, runs] of samples.entries()) {
      const medians = Object.fromEntries(Object.keys(runs[0]).map((key) => [key, median(runs.map((run) => run[key]))]));
      results[index].pages[path] = { median: medians, runs };
      console.log(`${roots.length > 1 ? (index === 0 ? "against " : "root    ") : ""}${path}`, medians);
    }
  }
} finally {
  await Promise.all(servers.map((server) => server.stop()));
}
if (options.json) writeFileSync(options.json, JSON.stringify({ preset: options.preset, results }, null, 2));
