// HTTP benchmark of the site's critical paths against a production server (`npm run build` first).
//
//   node bench/http.mjs [--root <project dir>] [--seconds 10] [--warmup 2] [--connections 8] [--port 3190]
//                       [--only <scenario>] [--json <file>] [--floor]
//
// Starts `next start` for the project, then for each path below runs `connections` keep-alive
// clients for `warmup` + `seconds` seconds and reports what the measured part did: requests per
// second, latency percentiles, the server's CPU time per request and its memory. Every request
// comes from a new client IP, so the proxy's rate limiter never answers in place of the page.
// --floor then serves the captured home page from bench/floor-server.mjs (no framework, fresh
// nonce per request) and measures that too: the floor for any server that renders nonces.
import http from "node:http";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values: options } = parseArgs({
  options: {
    root: { type: "string", default: process.cwd() },
    seconds: { type: "string", default: "10" },
    warmup: { type: "string", default: "2" },
    connections: { type: "string", default: "8" },
    port: { type: "string", default: "3190" },
    only: { type: "string" },
    json: { type: "string" },
    floor: { type: "boolean", default: false },
  },
});
const seconds = Number(options.seconds);
const warmup = Number(options.warmup);
const connections = Number(options.connections);
const port = Number(options.port);
const HOST = "127.0.0.1";

const CLOCK_TICKS = 100; // getconf CLK_TCK on Linux
function cpuMs(pid) {
  // utime + stime of the process and its waited-for children, in ms.
  const fields = readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1].split(" ");
  return ((Number(fields[11]) + Number(fields[12]) + Number(fields[13]) + Number(fields[14])) * 1000) / CLOCK_TICKS;
}
function memoryMb(pid) {
  const status = readFileSync(`/proc/${pid}/status`, "utf8");
  const kb = (name) => Number(status.match(new RegExp(`${name}:\\s+(\\d+)`))[1]);
  return { rss: kb("VmRSS") / 1024, peak: kb("VmHWM") / 1024 };
}

let ip = 0;
function nextIp() {
  ip += 1;
  return `10.${(ip >> 16) & 255}.${(ip >> 8) & 255}.${ip & 255}`;
}

const agent = new http.Agent({ keepAlive: true, maxSockets: connections });
function request(path, headers) {
  return new Promise((resolve, reject) => {
    const started = process.hrtime.bigint();
    const req = http.request(
      { host: HOST, port, path, agent, headers: { "x-forwarded-for": nextIp(), "user-agent": "bench", ...headers } },
      (res) => {
        let bytes = 0;
        res.on("data", (chunk) => (bytes += chunk.length));
        res.on("end", () => resolve({ status: res.statusCode, bytes, ms: Number(process.hrtime.bigint() - started) / 1e6 }));
        res.on("error", reject);
      },
    );
    req.on("error", reject);
    req.end();
  });
}

async function run(path, headers, durationMs) {
  const latencies = [];
  const statuses = {};
  let bytes = 0;
  const deadline = Date.now() + durationMs;
  await Promise.all(
    Array.from({ length: connections }, async () => {
      while (Date.now() < deadline) {
        const result = await request(path, headers);
        latencies.push(result.ms);
        statuses[result.status] = (statuses[result.status] ?? 0) + 1;
        bytes += result.bytes;
      }
    }),
  );
  return { latencies, statuses, bytes };
}

const percentile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];

/** Starts a server process and waits until it answers; `stop()` ends it. */
async function startServer(args, cwd) {
  const child = spawn(process.execPath, args, { cwd, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NODE_ENV: "production" } });
  const logs = [];
  child.stdout.on("data", (chunk) => logs.push(String(chunk)));
  child.stderr.on("data", (chunk) => logs.push(String(chunk)));
  for (let started = Date.now(); ; await delay(100)) {
    if (child.exitCode !== null || child.signalCode !== null || Date.now() - started > 30_000) {
      throw new Error(`server failed to start\n${logs.join("")}`);
    }
    const ready = await request("/robots.txt", {}).catch(() => null);
    if (ready?.status === 200) break;
  }
  return {
    pid: child.pid,
    async stop() {
      child.kill("SIGTERM");
      await new Promise((resolve) =>
        child.exitCode === null && child.signalCode === null ? child.once("exit", resolve) : resolve(),
      );
    },
  };
}

async function measure(server, scenario) {
  await run(scenario.path, scenario.headers ?? {}, warmup * 1000);
  const cpuBefore = cpuMs(server.pid);
  const started = process.hrtime.bigint();
  const { latencies, statuses, bytes } = await run(scenario.path, scenario.headers ?? {}, seconds * 1000);
  const elapsed = Number(process.hrtime.bigint() - started) / 1e9;
  const serverCpu = cpuMs(server.pid) - cpuBefore;
  latencies.sort((a, b) => a - b);
  const result = {
    scenario: scenario.name,
    path: scenario.path,
    requests: latencies.length,
    rps: latencies.length / elapsed,
    p50: percentile(latencies, 50),
    p90: percentile(latencies, 90),
    p99: percentile(latencies, 99),
    cpuMsPerRequest: serverCpu / latencies.length,
    bytes: Math.round(bytes / latencies.length),
    statuses,
    ...memoryMb(server.pid),
  };
  console.log(
    `${result.scenario.padEnd(34)} ${result.rps.toFixed(1).padStart(8)} req/s  p50 ${result.p50.toFixed(2).padStart(7)} ms  p99 ${result.p99
      .toFixed(2)
      .padStart(7)} ms  cpu ${result.cpuMsPerRequest.toFixed(3).padStart(7)} ms/req  ${String(result.bytes).padStart(7)} B  ${JSON.stringify(
      statuses,
    )}  rss ${result.rss.toFixed(0)} MB`,
  );
  return result;
}

function get(path) {
  return new Promise((resolve, reject) =>
    http
      .get({ host: HOST, port, path, agent, headers: { "x-forwarded-for": nextIp() } }, (res) => {
        let text = "";
        res.on("data", (chunk) => (text += chunk));
        res.on("end", () => resolve(text));
      })
      .on("error", reject),
  );
}

const results = [];
let home;
const next = await startServer(["./node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", HOST], options.root);
try {
  home = await get("/");
  // A JavaScript chunk the home page loads: the static-file path, which skips the proxy.
  const chunk = home.match(/\/_next\/static\/chunks\/[^"]+\.js/)[0];
  const scenarios = [
    { name: "home page (dynamic SSR)", path: "/" },
    { name: "detail page (dynamic SSR)", path: "/llama-marketing-system" },
    { name: "unknown page (404 SSR)", path: "/no-such-page" },
    { name: "client navigation (RSC payload)", path: "/conference", headers: { rsc: "1", "next-url": "/" } },
    { name: "robots.txt (prerendered)", path: "/robots.txt" },
    { name: "scanner probe (proxy 403)", path: "/.env" },
    { name: "JavaScript chunk (static file)", path: chunk },
  ].filter((scenario) => !options.only || scenario.name.includes(options.only));
  for (const scenario of scenarios) results.push(await measure(next, scenario));
} finally {
  await next.stop();
}

if (options.floor) {
  const floorDir = mkdtempSync(join(tmpdir(), "bench-"));
  const page = join(floorDir, "home.html");
  let floor;
  try {
    writeFileSync(page, home);
    floor = await startServer([fileURLToPath(new URL("./floor-server.mjs", import.meta.url)), String(port), page]);
    results.push(await measure(floor, { name: "home page, bare server + fresh nonce", path: "/" }));
  } finally {
    await floor?.stop();
    rmSync(floorDir, { recursive: true, force: true });
  }
}

agent.destroy();
if (options.json) writeFileSync(options.json, JSON.stringify({ seconds, warmup, connections, results }, null, 2));
