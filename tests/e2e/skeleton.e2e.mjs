// The placeholder a page streams in behind (its loading.tsx, app/skeletons): it has the layout of that
// page, so nothing moves when it arrives. It used to be a bar on top, a two-column hero and a grid of
// cards, on a homepage with a sidebar and one column.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { laidOut, launchBrowser, nextClientIp, sitemapPaths, startServer } from "./harness.mjs";

let server;
let browser;

before(async () => {
  server = await startServer(Number(process.env.E2E_SKELETON_PORT ?? 3107));
  browser = await launchBrowser();
});

after(async () => {
  await browser?.close();
  await server?.stop();
});

const newWindow = ([width, height], javaScriptEnabled = true) =>
  browser.newPage({
    viewport: { width, height },
    javaScriptEnabled,
    reducedMotion: "reduce",
    extraHTTPHeaders: { "x-forwarded-for": nextClientIp() },
  });

/** Opens a page; without JavaScript it stays on its skeleton, exactly as the server sends it. */
async function open(path, size, javaScriptEnabled = true) {
  const page = await newWindow(size, javaScriptEnabled);
  await page.goto(server.baseUrl + path, { waitUntil: javaScriptEnabled ? "networkidle" : "load" });
  if (javaScriptEnabled) {
    await laidOut(page);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
  }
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
  bar: "#portfolio-home > nav > div:first-child",
  column: ".home-sidebar + div",
  about: "#about",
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
        // The skeleton reserves the first section. The rest of the right column streams in below it.
        const sides = name === "column" ? 3 : 4;
        const off = box && drawn[name] ? Math.max(...box.slice(0, sides).map((value, index) => Math.abs(value - drawn[name][index]))) : Infinity;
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

test("a link opens the next page at its top, or at the section it names, behind that page's own skeleton", async () => {
  const failures = [];
  const paths = (await sitemapPaths(server.baseUrl)).filter((path) => path !== "/");
  // Where the page is, and how far the section in its URL is from where a link should put it.
  const position = () => {
    const target = document.getElementById(location.hash.slice(1));
    const clearance = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    return { y: Math.round(scrollY), off: !target || atEnd ? 0 : Math.round(target.getBoundingClientRect().top - clearance) };
  };

  await Promise.all(
    [[1440, 900], [375, 812]].map(async (size) => {
      const page = await newWindow(size);
      // The pages whose skeleton is there already. For a link in view Next.js fetches the route first, then its
      // skeleton, but for a link to the page it is on there is none to fetch.
      const fetched = new Set();
      page.on("request", async (request) => {
        const { "next-router-prefetch": ahead, "next-router-segment-prefetch": route } = request.headers();
        const { pathname } = new URL(request.url());
        if (!ahead || route || pathname === new URL(page.url()).pathname) return;
        const response = await request.response().catch(() => null);
        if (response && !(await response.finished().catch(Error))) fetched.add(pathname);
      });
      // The data of the page a link opens is held back until it is let go, as on a slow network, so the
      // skeleton always shows first.
      let hold = Promise.withResolvers();
      await page.route(
        (url) => url.searchParams.has("_rsc"),
        async (route) => {
          if (!route.request().headers()["next-router-prefetch"]) await hold.promise;
          await route.continue();
        },
      );
      await page.goto(server.baseUrl, { waitUntil: "networkidle" });
      await laidOut(page);

      const skeleton = page.locator('main[aria-busy="true"]');
      /** Follows the page's last link to `href`, so from well down the page. */
      const follow = async (href) => {
        const where = `${new URL(page.url()).pathname} → ${href} @${size[0]}px`;
        const [pathname, section] = href.split("#");
        // The homepage's timeline folds some of its links away.
        const unfold = page.locator("#experience button", { hasText: "展開其餘" });
        if (await unfold.isVisible()) await unfold.click();
        const link = page.locator(`main a[href="${href}"]:visible`).last();
        await link.scrollIntoViewIfNeeded();
        const from = await page.evaluate(() => scrollY);
        if (from < 400) failures.push(`${where}: the link is only ${from}px down the page`);
        // Nothing is fetched if it is there from the start, as one fallback for every route would be.
        for (let waited = 0; waited < 5_000 && !fetched.has(pathname); waited += 20) await page.waitForTimeout(20);
        fetched.add(pathname);
        await page.evaluate(() => new Promise((resolve) => requestIdleCallback(resolve)));

        hold = Promise.withResolvers();
        await link.click();
        await skeleton.waitFor();
        const drawn = Object.keys(await page.evaluate(placeholders));
        const own = pathname === "/" ? "sidebar" : "column";
        if (!drawn.includes(own)) failures.push(`${where}: its skeleton draws ${drawn}`);
        const { y } = await page.evaluate(position);
        if (y !== 0) failures.push(`${where}: the skeleton shows ${y}px down`);

        hold.resolve();
        await skeleton.waitFor({ state: "detached" });
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const landed = await page.evaluate(position);
        if (section ? Math.abs(landed.off) > 2 : landed.y !== 0) {
          failures.push(`${where}: ${section ? `lands ${landed.off}px from the section` : `opens ${landed.y}px down`}`);
        }
      };

      for (const [nth, path] of paths.entries()) {
        await follow(path);
        await follow("/");
        await follow(path);
        // A link within the page fires popstate, as Back does. It must not pass for one.
        if (nth % 2) await page.locator(".skip-link").press("Enter");
        await follow("/#contact");
      }
      await page.close();
    }),
  );
  assert.deepEqual(failures, []);
});
