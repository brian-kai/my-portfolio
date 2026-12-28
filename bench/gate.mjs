// In-process benchmark of the request gate: proxy() and the security helpers it calls.
//
//   node --import ./tests/setup/register.mjs bench/gate.mjs [--root <project dir>] [--runs 5]
//
// --root points at another checkout (say, an older commit) to compare. Each case is timed over
// fresh inputs, `runs` times after a warm-up run; the median time per call is reported. Then the
// rate limiter is flooded at three table sizes, to show how a check's cost grows with the table.
import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { NextRequest } from "next/server";

const { values: options } = parseArgs({
  options: { root: { type: "string", default: process.cwd() }, runs: { type: "string", default: "5" }, json: { type: "string" } },
});
const root = resolve(options.root);
const { proxy } = await import(pathToFileURL(`${root}/proxy.ts`).href);
const security = await import(pathToFileURL(`${root}/lib/security.ts`).href);
const runs = Number(options.runs);

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
let ip = 0;
const nextIp = () => {
  ip += 1;
  return `10.${(ip >> 16) & 255}.${(ip >> 8) & 255}.${ip & 255}`;
};
const request = (path, headers = {}) =>
  new NextRequest(`https://example.com${path}`, {
    headers: { "user-agent": CHROME, accept: "text/html", "x-forwarded-for": nextIp(), ...headers },
  });

/** Median ns per call of fn(input) over `count` fresh inputs, repeated `runs` times. */
function time(makeInput, fn, count) {
  const samples = [];
  for (let run = 0; run < runs + 1; run++) {
    const inputs = Array.from({ length: count }, (_, i) => makeInput(i));
    const started = process.hrtime.bigint();
    for (const input of inputs) fn(input);
    const ns = Number(process.hrtime.bigint() - started) / count;
    if (run > 0) samples.push(ns); // the first run warms up the JIT
  }
  samples.sort((a, b) => a - b);
  return samples[Math.floor(samples.length / 2)];
}

const benignPaths = ["/", "/conference", "/llama-marketing-system", "/_next/static/chunks/abc.js", "/icon.svg", "/robots.txt"];
const probePaths = ["/.env", "/wp-admin/install.php", "/%2e%65nv", "/backup.sql", "/.git/config", "/phpmyadmin/"];
const hrefs = ["/conference", "https://github.com/someone", "mailto:someone@example.com", "javascript:alert(1)", "//evil.example", "#top"];
const pick = (list) => (i) => list[i % list.length];

const returning = (i) => `10.200.${(i >> 8) & 15}.${i & 255}`; // 4,096 clients, each well within budget

const cases = [
  // First, before the flood fills the limiter past capacity: the usual case, clients it already knows.
  ["proxy: page request, returning client", (i) => request("/llama-marketing-system", { "x-forwarded-for": returning(i) }), (r) => proxy(r), 20_000],
  // Then a flood: every request from a new client, so once 10,000 are tracked each one evicts.
  ["proxy: page request, new client (flood)", () => request("/llama-marketing-system"), (r) => proxy(r), 20_000],
  ["proxy: client-router request", () => request("/conference", { "next-url": "/" }), (r) => proxy(r), 20_000],
  ["proxy: scanner probe", () => request("/.env"), (r) => proxy(r), 20_000],
  ["proxy: blocked user agent", () => request("/", { "user-agent": "sqlmap/1.7" }), (r) => proxy(r), 20_000],
  ["isBlockedProbePath (benign + probe mix)", pick([...benignPaths, ...probePaths]), (p) => security.isBlockedProbePath(p), 200_000],
  ["isSafeHref (mixed hrefs)", pick(hrefs), (h) => security.isSafeHref(h), 200_000],
  ["isBlockedUserAgent (browser UA)", () => CHROME, (ua) => security.isBlockedUserAgent(ua), 200_000],
  ["getClientIp", () => new Headers({ "x-forwarded-for": `${nextIp()}, 10.0.0.1` }), (h) => security.getClientIp(h), 100_000],
  ["RateLimiter.check (new client, full table)", (i) => `k${i}`, (() => { const l = new security.RateLimiter({ maxRequests: 120, windowMs: 60_000 }); return (k) => l.check(k); })(), 200_000],
  ["buildContentSecurityPolicy", () => ({ nonce: "MDAwMDAwMDAtMDAwMC00MDAwLTgwMDAtMDAwMDAwMDAwMDAw", isDev: false, isHttps: true }), (o) => security.buildContentSecurityPolicy(o), 200_000],
];

const results = [];
for (const [name, makeInput, fn, count] of cases) {
  const ns = time(makeInput, fn, count);
  results.push({ name, ns });
  console.log(`${name.padEnd(50)} ${ns.toFixed(0).padStart(8)} ns/call`);
}
// Building the NextRequest itself, which Next.js does for every request before proxy() runs.
const construct = time(() => null, () => request("/llama-marketing-system"), 20_000);
console.log(`${"(reference) new NextRequest".padEnd(50)} ${construct.toFixed(0).padStart(8)} ns/call`);

// The limiter in a sustained flood, at three table sizes: every check comes from a new client, so
// once the table is full every check evicts. An eviction that is not O(1) shows here. The first
// 3x the capacity warms up (V8's table reaches its steady size); the next 2x is timed.
const scaling = [];
for (const maxEntries of [1_000, 10_000, 100_000]) {
  const limiter = new security.RateLimiter({ maxRequests: 120, windowMs: 60_000, maxEntries });
  let client = 0;
  const flood = (count) => {
    const started = process.hrtime.bigint();
    for (let i = 0; i < count; i++) limiter.check(`flood-${client++}`, 1_000_000);
    return Number(process.hrtime.bigint() - started) / count;
  };
  flood(3 * maxEntries);
  const ns = flood(2 * maxEntries);
  scaling.push({ maxEntries, ns });
  console.log(`${`RateLimiter.check, flood, ${maxEntries.toLocaleString("en-US")} clients tracked`.padEnd(50)} ${ns.toFixed(0).padStart(8)} ns/call`);
}
if (options.json) (await import("node:fs")).writeFileSync(options.json, JSON.stringify({ root, runs, results, construct, scaling }, null, 2));
