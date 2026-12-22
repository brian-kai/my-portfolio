// Laying out a whole page takes a phone some tenths of a second, in which it shows nothing. So only the
// first screen is laid out until it is there (app/opening.ts). These tests hold the scripts back: the page
// then stays as it is when it is first painted.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium } from "playwright";
import { forEachOf, laidOut, openPage, sitemapPaths, startServer } from "./harness.mjs";

const SIZES = [{ width: 375, height: 812 }, { width: 1440, height: 900 }];
let server;
let browser;

before(async () => {
  server = await startServer(Number(process.env.E2E_OPENING_PORT ?? 3114));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
});

after(async () => {
  await browser?.close();
  await server?.stop();
});

/** A window of this size whose pages get no script files until `release()`. */
async function windowWithoutScripts(viewport) {
  const page = await openPage(browser, "about:blank", { width: viewport.width, viewport });
  let release;
  const released = new Promise((resolve) => (release = resolve));
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    await released;
    await route.continue().catch(() => {}); // the page may be gone
  });
  return { page, release };
}

/** Opens `url` and waits until the page has taken the skeleton's place and been painted. */
async function openUnscripted(page, url) {
  await page.goto(url, { waitUntil: "commit" });
  await untilPainted(page);
}

async function untilPainted(page) {
  await page.locator("main:not([aria-busy]) h1").first().waitFor();
  await page.waitForLoadState("domcontentloaded").catch(() => {});
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let frame = 0; frame < 3; frame++) await new Promise((resolve) => requestAnimationFrame(resolve));
  });
}

/** What is in the window and how far into it, the height of the page, and how many sections are not laid out yet. */
const layout = (page) =>
  page.evaluate(() => {
    const boxes = [];
    for (const element of document.querySelectorAll("main *")) {
      if (!element.checkVisibility({ contentVisibilityAuto: true })) continue;
      const { top, bottom, left, width } = element.getBoundingClientRect();
      if (top < innerHeight && bottom > 0) boxes.push([element.tagName, element.textContent.slice(0, 20), top, Math.min(bottom, innerHeight), left, width].join(" "));
    }
    return {
      boxes,
      height: document.documentElement.scrollHeight,
      waiting: Array.from(document.querySelectorAll("main section")).filter((section) => !section.firstElementChild.checkVisibility({ contentVisibilityAuto: true })).length,
    };
  });

test("a page lays out its first screen first, and then all the rest, with nothing moving on the first screen", async () => {
  const failures = [];
  const cases = (await sitemapPaths(server.baseUrl)).flatMap((path) => SIZES.map((viewport) => ({ path, viewport })));
  await forEachOf(cases, async ({ path, viewport }) => {
    const label = `${path} @${viewport.width}`;
    const { page, release } = await windowWithoutScripts(viewport);
    await openUnscripted(page, server.baseUrl + path);
    const first = await layout(page);
    if (first.waiting === 0) failures.push(`${label}: laid out whole before it is painted`);

    release();
    await laidOut(page);
    await untilPainted(page);
    const then = await layout(page);
    if (then.waiting > 0) failures.push(`${label}: ${then.waiting} sections never laid out`);
    assert.deepEqual(then.boxes, first.boxes, `${label}: moved on the first screen`);
    const styled = await page.locator("main section[style*='content-visibility']").count();
    if (styled > 0) failures.push(`${label}: ${styled} sections keep a style they had while the page opened`);

    // The height it has when nothing waits: here, when the browser is to return to a place on it.
    await page.reload({ waitUntil: "networkidle" });
    const whole = await layout(page);
    if (whole.height !== then.height) failures.push(`${label}: ${then.height}px high, not ${whole.height}px`);
    await page.context().close();
  });
  assert.deepEqual(failures, []);
});

test("whatever the reader does first, the page is whole at once, and End goes to its end", async () => {
  const actions = {
    "a key": (page) => page.keyboard.press("Shift"),
    "a click": (page) => page.mouse.click(5, 400),
    "the wheel": (page) => page.mouse.wheel(0, 200),
    "a press by assistive technology": (page) => page.evaluate(() => document.querySelector("main h1").click()),
    "a script that scrolls": (page) => page.evaluate(() => window.scrollTo(0, 200)),
  };
  for (const [name, act] of Object.entries(actions)) {
    const { page, release } = await windowWithoutScripts(SIZES[1]);
    await openUnscripted(page, `${server.baseUrl}/`);
    assert.ok((await layout(page)).waiting > 0, "the homepage opens in parts");
    await act(page);
    await laidOut(page);
    assert.equal((await layout(page)).waiting, 0, `after ${name} parts of the page still wait`);
    await page.keyboard.press("End");
    await page.waitForFunction(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight);
    const end = await page.evaluate(() => scrollY);
    release();
    await page.waitForLoadState("networkidle");
    assert.equal(await page.evaluate(() => scrollY), end, `after ${name} the end of the page moved`);
    await page.context().close();
  }
});

test("where the browser is to go to a place on the page, the page is whole from the start", async () => {
  const { page, release } = await windowWithoutScripts(SIZES[0]);
  const whole = async (how) => {
    await untilPainted(page);
    assert.equal((await layout(page)).waiting, 0, `parts of the page wait ${how}`);
  };
  await openUnscripted(page, `${server.baseUrl}/#certificates`);
  await whole("on the way to a section");
  await openUnscripted(page, `${server.baseUrl}/conference`);
  await page.reload({ waitUntil: "commit" });
  await whole("on a reload");
  await page.goto(`${server.baseUrl}/robots.txt`);
  await page.goBack({ waitUntil: "commit" });
  await whole("on the way back");
  release();
  await page.context().close();
});
