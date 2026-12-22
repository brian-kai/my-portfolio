// The placeholder every page streams in behind (app/loading.tsx, app/skeletons): it has the layout of
// the page being opened, so nothing moves when that arrives. It used to be a bar on top, a two-column
// hero and a grid of cards, on a homepage with a sidebar and one column.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium } from "playwright";
import { nextClientIp, sitemapPaths, startServer } from "./harness.mjs";

let server;
let browser;

before(async () => {
  server = await startServer(Number(process.env.E2E_SKELETON_PORT ?? 3107));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
});

after(async () => {
  await browser?.close();
  await server?.stop();
});

/** Opens a page; without JavaScript it stays on its skeleton, exactly as the server sends it. */
async function open(path, [width, height], javaScriptEnabled = true) {
  const page = await browser.newPage({
    viewport: { width, height },
    javaScriptEnabled,
    reducedMotion: "reduce",
    extraHTTPHeaders: { "x-forwarded-for": nextClientIp() },
  });
  await page.goto(server.baseUrl + path, { waitUntil: javaScriptEnabled ? "networkidle" : "load" });
  if (javaScriptEnabled) await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return page;
}

/** Runs in the page: [x, y, width, height] of each named placeholder. */
const placeholders = () =>
  Object.fromEntries(
    Array.from(document.querySelectorAll('main[aria-busy="true"] [data-skeleton]'), (element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return [element.dataset.skeleton, [x, y, width, height]];
    }),
  );

/** Runs in the page: the same for the elements that `selectors` name; null for one that is missing. */
const elements = (selectors) =>
  Object.fromEntries(
    Object.entries(selectors).map(([name, selector]) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      return [name, box ? [box.x, box.y, box.width, box.height] : null];
    }),
  );

const HOME = {
  sidebar: ".home-sidebar",
  headline: "h1",
  intro: ".hero-intro > p:last-of-type",
  actions: ".hero-intro > div:last-child",
  nav: ".side-nav",
  "sidebar-end": ".home-sidebar > div:last-child",
  portrait: "#about figure",
  facts: "#about .surface-inset",
  lead: "#about .text-phrase",
  paragraphs: "#about .text-phrase + div",
  work: "#about [data-reveal-group]",
};

test("the homepage's skeleton is the page's own layout: from the sidebar to the first cards, every box is where the page puts it", async () => {
  const sizes = [[1440, 900], [1920, 1080], [1280, 800], [1366, 657], [1024, 768], [768, 1024], [430, 932], [375, 812], [320, 640]];
  const failures = [];
  await Promise.all(
    sizes.map(async (size) => {
      const [skeleton, home] = await Promise.all([open("/", size, false), open("/", size)]);
      const drawn = await skeleton.evaluate(placeholders);
      const real = await home.evaluate(elements, HOME);
      for (const [name, box] of Object.entries(real)) {
        const off = box && drawn[name] ? Math.max(...box.map((value, index) => Math.abs(value - drawn[name][index]))) : Infinity;
        if (off > 0.5) failures.push(`@${size.join("x")} ${name}: drawn at ${drawn[name]}, the page has it at ${box}`);
      }
      await Promise.all([skeleton.close(), home.close()]);
    }),
  );
  assert.deepEqual(failures, []);
});

test("every other page's skeleton has the page's frame: its bar and column, in its colours, and no sidebar", async () => {
  const failures = [];
  const frame = { bar: "main > nav > div", column: "#content + div" };
  const look = () => ({ amber: document.querySelector("main:not([hidden] *)").classList.contains("theme-amber"), wide: document.documentElement.scrollWidth });
  for (const path of (await sitemapPaths(server.baseUrl)).filter((path) => path !== "/")) {
    await Promise.all(
      [[1440, 900], [375, 812]].map(async (size) => {
        const [skeleton, page] = await Promise.all([open(path, size, false), open(path, size)]);
        const drawn = await skeleton.evaluate(placeholders);
        const real = await page.evaluate(elements, frame);
        const where = `${path} @${size[0]}px`;
        if (Object.keys(drawn).join() !== "bar,column") failures.push(`${where}: draws ${Object.keys(drawn)}`);
        // The bar is where it will be; the column has the page's place and width, whatever its length.
        for (const [name, sides] of [["bar", 4], ["column", 3]]) {
          for (let side = 0; side < sides; side += 1) {
            if (Math.abs((drawn[name]?.[side] ?? Infinity) - real[name][side]) > 0.5) failures.push(`${where} ${name}: drawn at ${drawn[name]}, the page has it at ${real[name]}`);
          }
        }
        const [before, after] = [await skeleton.evaluate(look), await page.evaluate(look)];
        if (before.amber !== after.amber) failures.push(`${where}: amber ${before.amber}, then ${after.amber}`);
        if (before.wide > size[0]) failures.push(`${where}: the skeleton scrolls sideways`);
        await Promise.all([skeleton.close(), page.close()]);
      }),
    );
  }
  assert.deepEqual(failures, []);
});

test("a link inside the site shows the skeleton of the page it opens", async () => {
  const page = await open("/", [1440, 900]);
  // Holds each page's data back (not what is prefetched for a link in view) until it is let go.
  let letGo = () => {};
  await page.route(
    (url) => url.searchParams.has("_rsc"),
    async (route) => {
      if (!route.request().headers()["next-router-prefetch"]) await new Promise((resolve) => (letGo = resolve));
      await route.continue();
    },
  );
  const follow = async (link, expected) => {
    await link.click();
    await page.locator('main[aria-busy="true"]').waitFor();
    const drawn = Object.keys(await page.evaluate(placeholders));
    letGo();
    await page.locator('main[aria-busy="true"]').waitFor({ state: "detached" });
    assert.deepEqual([drawn.includes("sidebar"), drawn.includes("column")], expected, `drawn: ${drawn}`);
  };
  await follow(page.locator('#projects a[href="/llama-marketing-system"]').first(), [false, true]);
  await follow(page.locator('main > nav a[href="/"]').first(), [true, false]);
  await page.close();
});
