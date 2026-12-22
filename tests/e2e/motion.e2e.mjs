// A page nobody touches should cost nothing. Decorative animations may run on, but on the compositor:
// the status dot's shadow and the running dots inside the system diagram (an animated SVG, whose every
// frame redraws the whole picture) each kept the main thread at work 60 times a second.
// tests/properties/motion.test.ts checks what the styles may animate.
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { chromium } from "playwright";
import { forEachOf, openPage, sitemapPaths, startServer } from "./harness.mjs";

const PORT = Number(process.env.E2E_MOTION_PORT || 3113);
/**
 * How long to watch, in ms, and how many frames the main thread may make in it. An animation it runs
 * takes one every 17 ms, 48 in all; one the compositor runs, a few each time it starts over, to
 * send the page its animationiteration event (React listens for those).
 */
const WATCH = 800;
const FRAMES = 16;
let server;
let directory;

before(async () => {
  server = await startServer(PORT);
  directory = await mkdtemp(path.join(tmpdir(), "motion-"));
});

after(async () => {
  await server?.stop();
  if (directory) await rm(directory, { recursive: true });
});

test("at rest a page leaves the main thread alone, whichever part of it is in view", async () => {
  const busy = [];
  const cases = (await sitemapPaths(server.baseUrl)).flatMap((route) => [375, 1440].map((width) => ({ route, width })));
  await forEachOf(cases, async ({ route, width }) => {
    // A browser each: a trace takes in all of a browser's pages.
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    const page = await openPage(browser, server.baseUrl + route, { width, reducedMotion: "no-preference" });
    // A window as tall as the page has all of it in view at once.
    await page.setViewportSize({ width, height: await page.evaluate(() => document.documentElement.scrollHeight) });
    await page.evaluate(() => Promise.all(Array.from(document.images, (image) => image.decode().catch(() => {}))));
    await page.waitForTimeout(700);

    const file = path.join(directory, `${route.replaceAll("/", "_")}-${width}.json`);
    await browser.startTracing(page, { path: file, categories: ["devtools.timeline"] });
    await page.waitForTimeout(WATCH);
    await browser.stopTracing();
    await browser.close();

    const { traceEvents } = JSON.parse(await readFile(file, "utf8"));
    const frames = traceEvents.filter(({ name }) => name === "Layerize").length; // once a frame
    if (frames > FRAMES) busy.push(`${route} @${width}: ${frames} frames in ${WATCH} ms`);
  });
  assert.deepEqual(busy, []);
});

test("with reduced motion nothing animates, at the top of a page or on the way down", async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const moving = [];
  await forEachOf(await sitemapPaths(server.baseUrl), async (route) => {
    const page = await openPage(browser, server.baseUrl + route, { width: 1440 });
    const seen = await page.evaluate(async () => {
      const names = new Set();
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.75) {
        scrollTo({ top: y, behavior: "instant" });
        await new Promise((resolve) => setTimeout(resolve, 50));
        for (const { animationName, id, effect } of document.getAnimations()) names.add(`${animationName ?? id}: ${effect.target.className}`);
      }
      return [...names];
    });
    moving.push(...seen.map((what) => `${route}: ${what}`));
    await page.context().close();
  });
  await browser.close();
  assert.deepEqual(moving, []);
});
