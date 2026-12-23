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

test("nothing around what moves by itself has the compositor draw it twice: no mask, no filter, no clip but a box", async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const failures = new Set();
  let moving = 0;
  await forEachOf(await sitemapPaths(server.baseUrl), async (route) => {
    const page = await openPage(browser, server.baseUrl + route, { width: 1440, reducedMotion: "no-preference" });
    const found = await page.evaluate(() =>
      document
        .getAnimations()
        .filter(({ effect }) => effect.getComputedTiming().iterations === Infinity)
        .map(({ effect: { target } }) => {
          const around = [];
          for (let element = target; element; element = element.parentElement) {
            const { clipPath, maskImage, filter } = getComputedStyle(element);
            for (const value of [clipPath, maskImage, filter]) if (value !== "none") around.push(`${element.tagName.toLowerCase()}: ${value}`);
          }
          return { name: target.getAttribute("class"), around };
        }),
    );
    moving += found.length;
    for (const { name, around } of found) for (const what of around) failures.add(`${route}: ${name} in ${what}`);
    await page.context().close();
  });
  await browser.close();
  assert.ok(moving > 25, `${moving} things that move`);
  assert.deepEqual([...failures], []);
});

/** What moves by itself outside a dialog, and how much of it is moving now. */
const ownMotion = (page) =>
  page.evaluate(() => {
    const animations = document
      .getAnimations()
      .filter(({ effect }) => effect.getComputedTiming().iterations === Infinity && !effect.target.closest('[aria-modal="true"]'));
    return { all: animations.length, moving: animations.filter(({ playState }) => playState === "running").length };
  });

test("behind an open viewer or drawer nothing moves, and once it is closed all of it moves on", async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const failures = [];
  let withMotion = 0;
  const cases = (await sitemapPaths(server.baseUrl)).flatMap((route) => [375, 1440].map((width) => ({ route, width })));
  await forEachOf(cases, async ({ route, width }) => {
    const page = await openPage(browser, server.baseUrl + route, { width, reducedMotion: "no-preference" });
    const { all } = await ownMotion(page);
    if (all) withMotion += 1;
    const triggers = ['[aria-label="開啟導覽選單"]', 'main button[aria-label^="放大檢視"]', 'main button[aria-label^="檢視"], main button.surface-card-interactive'];
    // The second time the viewer's code is there already, and it opens without the dialog that waits for it.
    for (const selector of [...triggers, ...triggers]) {
      const trigger = page.locator(selector).filter({ visible: true }).first();
      if (!(await trigger.count())) continue;
      await trigger.click();
      await page.waitForFunction(() => document.activeElement?.closest('[aria-modal="true"]') && !document.querySelector('[role="dialog"] [role="status"]'));
      const open = await ownMotion(page);
      if (open.moving) failures.push(`${route} @${width}: ${open.moving} of ${open.all} still move behind what ${selector} opens`);
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "detached" });
      const closed = await ownMotion(page);
      if (closed.moving !== all) failures.push(`${route} @${width}: ${closed.moving} of ${all} move once what ${selector} opens is closed`);
    }
    await page.context().close();
  });
  await browser.close();
  assert.ok(withMotion >= 4, `${withMotion} pages with something that moves by itself`);
  assert.deepEqual(failures, []);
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

/**
 * What the pointer moves on a page: every element whose transform is another one once the mouse is on
 * everything, or everything is pressed.
 */
async function movedByPointer(page) {
  const client = await page.context().newCDPSession(page);
  await client.send("DOM.enable");
  await client.send("CSS.enable");
  const { root } = await client.send("DOM.getDocument", { depth: 0 });
  const { nodeIds } = await client.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "body *" });
  const placed = () =>
    page.evaluate(() =>
      Array.from(document.body.querySelectorAll("*"), (element) => {
        const places = [undefined, "::before", "::after"].map((part) => {
          const { transform, translate, scale, rotate } = getComputedStyle(element, part);
          return [transform, translate, scale === "1" ? "none" : scale, rotate].join();
        });
        return { element: `${element.localName}.${element.getAttribute("class")}`, place: places.join() };
      }),
    );

  const rest = await placed();
  const moved = new Set();
  for (const forcedPseudoClasses of [["hover"], ["hover", "active"]]) {
    await Promise.all(nodeIds.map((nodeId) => client.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses })));
    await page.waitForTimeout(300); // the longest transition, where they run
    (await placed()).forEach(({ element, place }, index) => {
      if (place !== rest[index].place) moved.add(`${forcedPseudoClasses.at(-1)}: ${element}`);
    });
  }
  return [...moved];
}

test("with reduced motion nothing moves under the pointer or when pressed", async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const free = await openPage(browser, server.baseUrl, { width: 1440, reducedMotion: "no-preference" });
  assert.ok((await movedByPointer(free)).length > 10, "the check sees what moves when motion is welcome");
  const moved = [];
  await forEachOf(await sitemapPaths(server.baseUrl), async (route) => {
    const page = await openPage(browser, server.baseUrl + route, { width: 1440 });
    moved.push(...(await movedByPointer(page)).map((what) => `${route} ${what}`));
    await page.context().close();
  });
  await browser.close();
  assert.deepEqual(moved, []);
});

test("what is on screen when a page loads never fades in; the rest does, once, when scrolled to", async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const wrong = [];
  await forEachOf(await sitemapPaths(server.baseUrl), async (route) => {
    const page = await openPage(browser, server.baseUrl + route, {
      width: 1440,
      reducedMotion: "no-preference",
      // The element of every element.animate() call.
      init: () => {
        const { animate } = Element.prototype;
        window.faded = [];
        Element.prototype.animate = function (...args) {
          window.faded.push(this);
          return animate.apply(this, args);
        };
      },
    });
    const { early, missed, twice, targets, faint } = await page.evaluate(async () => {
      // Two frames, so that the page's observers have seen the first of them, however slow the machine.
      const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const step = (y) => {
        scrollTo({ top: y, behavior: "instant" });
        return frames();
      };
      await new Promise((resolve) => requestIdleCallback(resolve)); // the page's scripts have run
      await frames();
      const early = faded.length;

      const targets = [...document.querySelectorAll("main :is([data-reveal], [data-reveal-group] > *)")].filter((element) => element.checkVisibility());
      const below = targets.filter((element) => element.getBoundingClientRect().top >= innerHeight);
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) await step(y);
      for (let y = document.documentElement.scrollHeight; y > 0; y -= innerHeight) await step(y);
      await Promise.all(targets.flatMap((element) => element.getAnimations()).map((animation) => animation.finished));
      return {
        early,
        targets: below.length,
        missed: below.filter((element) => !faded.includes(element)).length,
        twice: faded.length - new Set(faded).size,
        faint: targets.filter((element) => getComputedStyle(element).opacity !== "1").length,
      };
    });
    if (early) wrong.push(`${route}: something fades in on load`);
    if (missed || twice || faint) wrong.push(`${route}: of ${targets} below the window ${missed} never faded in, ${twice} did twice, ${faint} stayed faint`);
    await page.context().close();
  });
  await browser.close();
  assert.deepEqual(wrong, []);
});

test("the light on a card follows the mouse, and only the card under it is lit", async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const page = await openPage(browser, server.baseUrl, { width: 1440, reducedMotion: "no-preference" });
  const cards = page.locator(".proof-cell");
  await cards.first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(500); // the panel rises into place first
  for (const [index, x, y] of [[0, 30, 40], [1, 90, 25], [2, 55, 70]]) {
    const box = await cards.nth(index).boundingBox();
    await page.mouse.move(box.x + x, box.y + y, { steps: 3 });
    await page.waitForTimeout(300);
    const lit = await cards.evaluateAll((all) =>
      all.flatMap((card, place) => {
        const at = (name) => Math.round(parseFloat(card.style.getPropertyValue(name)));
        return getComputedStyle(card, "::after").opacity === "1" ? [{ place, x: at("--spotlight-x"), y: at("--spotlight-y") }] : [];
      }),
    );
    assert.equal(lit.length, 1, "one card is lit");
    assert.equal(lit[0].place, index);
    assert.ok(Math.abs(lit[0].x - x) <= 1 && Math.abs(lit[0].y - y) <= 1, `lit at ${lit[0].x}, ${lit[0].y}, not under the mouse at ${x}, ${y}`);
  }
  await browser.close();
});
