import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import test, { after, before } from "node:test";
import { gzipSync } from "node:zlib";
import { imageConfigDefault } from "next/dist/shared/lib/image-config.js";
import { fetchText, forEachOf, laidOut, launchBrowser, nextClientIp, openPage, sitemapPaths, startServer } from "./harness.mjs";

let server, browser;
before(async () => {
  server = await startServer(Number(process.env.E2E_PAGES_PORT ?? 3105));
  browser = await launchBrowser();
});
after(async () => {
  await browser?.close();
  await server?.stop();
});

test("every public page fits, hydrates and decodes images without CSP violations or third-party requests at both sizes", async t => {
  // Chromium uses the process setting for animations inside SVG images.
  const browser = await launchBrowser({ args: ["--force-prefers-reduced-motion"] });
  t.after(() => browser.close());
  const output = process.env.CAPTURE_DIR;
  if (output) await mkdir(output, { recursive: true });
  const errors = [];
  for (const path of await sitemapPaths(server.baseUrl)) {
    for (const width of [375, 1440]) {
      const label = `${path} @${width}`;
      const page = await browser.newPage({
        viewport: { width, height: width === 375 ? 844 : 900 },
        isMobile: width === 375,
        hasTouch: width === 375,
        extraHTTPHeaders: { "x-forwarded-for": nextClientIp() },
        reducedMotion: "reduce",
      });
      page.on("pageerror", error => errors.push(`${label}: ${error.message}`));
      page.on("console", msg => {
        if (["error", "warning"].includes(msg.type())) errors.push(`${label}: ${msg.text()}`);
      });
      page.on("request", request => {
        const url = new URL(request.url());
        if (!["blob:", "data:"].includes(url.protocol) && url.origin !== server.baseUrl) {
          errors.push(`${label}: third-party request ${url}`);
        }
      });
      await page.addInitScript(() => {
        window.cspViolations = [];
        document.addEventListener("securitypolicyviolation", event =>
          window.cspViolations.push(`${event.violatedDirective} blocked ${event.blockedURI}`),
        );
      });
      await page.goto(server.baseUrl + path);
      await laidOut(page);
      // Include lazy images far below the fold, even when a scroll sweep skips them.
      const broken = await page.evaluate(async () => {
        const images = [...document.images];
        for (const image of images) image.loading = "eager";
        await Promise.all([document.fonts.ready, ...images.map(img => img.decode().catch(() => {}))]);
        return images.filter(img => !img.currentSrc || !img.naturalWidth || !img.hasAttribute("alt") ||
          (!img.alt.trim() && !img.closest('a')?.textContent.trim() && !img.closest('[aria-hidden="true"],button[aria-label]')))
          .map(img => img.outerHTML.slice(0, 150));
      });
      errors.push(...broken.map(img => `${label}: ${img}`));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, label);
      if (output) await page.screenshot({ fullPage: true, path: `${output}/${width}-${path.slice(1) || "home"}.png` });
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForLoadState("networkidle");
      for (const violation of await page.evaluate(() => window.cspViolations)) errors.push(`${label}: CSP ${violation}`);
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
});

/** A page that keeps account of its layout shifts, however they came about: [{ value, what }]. */
async function pageCountingShifts(options) {
  const page = await openPage(browser, "about:blank", options);
  await page.addInitScript(() => {
    window.shifts = [];
    new PerformanceObserver(list => {
      for (const { value, sources } of list.getEntries()) {
        const node = sources[0]?.node;
        window.shifts.push({ value, what: (node?.textContent.trim() || node?.outerHTML || "?").slice(0, 60) });
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  return page;
}

/** What has moved since the last call and by how much in all, or "" if by no more than `limit`. */
async function movedMore(page, limit) {
  const shifts = await page.evaluate(() => window.shifts.splice(0));
  const total = shifts.reduce((sum, { value }) => sum + value, 0);
  return total > limit ? `${total.toFixed(4)} (${shifts.map(({ what }) => what).join(" | ")})` : "";
}

test("nothing moves by itself: not while a page streams in behind its skeleton over a slow connection, nor while it is read to its end", async () => {
  const failures = [];
  const cases = (await sitemapPaths(server.baseUrl)).flatMap(path => [375, 1440].map(width => ({ path, width })));
  await forEachOf(cases, async ({ path, width }) => {
    const page = await pageCountingShifts({ width, reducedMotion: "no-preference" });
    // Coming from another page the fonts are here already (without them is the next test's business);
    // this page and its images come slowly.
    await page.goto(`${server.baseUrl}/no-such-page`, { waitUntil: "networkidle" });
    const network = await page.context().newCDPSession(page);
    await network.send("Network.enable");
    await network.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 90_000 });
    await page.goto(server.baseUrl + path, { waitUntil: "load" });
    // On to the images further down, which load as the reader nears them.
    await network.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.75) {
        scrollTo({ top: y, behavior: "instant" });
        await new Promise(resolve => setTimeout(resolve, 60));
      }
      await new Promise(resolve => setTimeout(resolve, 200));
    });
    const moved = await movedMore(page, 0.001);
    if (moved) failures.push(`${path} @${width}: ${moved}`);
    await page.context().close();
  });
  assert.deepEqual(failures, []);
});

// Sized by the file itself, an image has no room until that file is here, and then pushes in.
test("every image has the room before it arrives that it takes once it is here, and the shape it says it has", async () => {
  const failures = [];
  let images = 0;
  const cases = (await sitemapPaths(server.baseUrl)).flatMap(path => [375, 640, 1440].map(width => ({ path, width })));
  await forEachOf(cases, async ({ path, width }) => {
    const page = await openPage(browser, "about:blank", { width });
    const { promise: released, resolve: release } = Promise.withResolvers();
    await page.route(url => /\/_next\/image|\.(svg|png|jpe?g|webp|avif)$/.test(url.pathname), async route => {
      await released;
      await route.continue().catch(() => {}); // The page may have closed.
    });
    await page.goto(server.baseUrl + path, { waitUntil: "domcontentloaded" });
    await page.locator("main h1").first().waitFor();
    await laidOut(page);
    const boxes = () => page.evaluate(() => Array.from(document.images, image => {
      const { left, top, width, height } = image.getBoundingClientRect();
      // A photo stored on its side, with a note to turn it, says it is wide and is tall.
      const shape = image.naturalWidth / image.naturalHeight / (image.getAttribute("width") / image.getAttribute("height"));
      return { name: image.alt || image.src, box: [left, top + scrollY, width, height].map(Math.round), shape };
    }));
    // All of them asked for at once: a lazy one would wait for the reader to come near.
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => Array.from(document.images, image => (image.loading = "eager")));
    const before = await boxes();
    assert.ok(!(await page.evaluate(() => Array.from(document.images).some(image => image.naturalWidth > 0))), `${path}: an image was not held back`);
    release();
    await page.waitForFunction(() => Array.from(document.images).every(image => image.complete));
    const after = await boxes();
    images += after.length;
    after.forEach(({ name, box, shape }, index) => {
      const was = before[index].box;
      if (!(Math.abs(shape - 1) < 0.02)) failures.push(`${path} @${width}: ${name} is ${shape.toFixed(2)} times as wide for its height as it says`);
      if (box.some((value, side) => Math.abs(value - was[side]) > 1)) failures.push(`${path} @${width}: ${name}: ${was} → ${box}`);
    });
    await page.context().close();
  });
  assert.ok(images > 0);
  assert.deepEqual(failures, []);
});

// The browser asks for an image at a low priority until it has laid the page out and seen the image in it, which is
// late for the photo that is most of what a reader sees first (its largest contentful paint).
test("a photo that is the largest thing on the first screen is asked for first, and those far below only when the reader comes near", async () => {
  const failures = [];
  let largest = 0;
  let below = 0;
  const cases = (await sitemapPaths(server.baseUrl)).flatMap(path => [[375, 812], [768, 1024], [1440, 900]].map(size => ({ path, size })));
  await forEachOf(cases, async ({ path, size: [width, height] }) => {
    const label = `${path} @${width}`;
    const page = await openPage(browser, "about:blank", { width, viewport: { width, height } });
    const browserSide = await page.context().newCDPSession(page);
    await browserSide.send("Network.enable");
    const priorities = new Map();
    browserSide.on("Network.requestWillBeSent", ({ request: { url, initialPriority } }) => {
      if (!priorities.has(url)) priorities.set(url, initialPriority);
    });
    await page.goto(server.baseUrl + path, { waitUntil: "networkidle" });
    await page.locator("main h1").first().waitFor();
    const { url, images } = await page.evaluate(async () => {
      const entries = await new Promise(resolve => {
        new PerformanceObserver(list => resolve(list.getEntries())).observe({ type: "largest-contentful-paint", buffered: true });
      });
      return {
        url: entries.at(-1).url,
        images: Array.from(document.images, image => ({ name: image.alt || image.currentSrc, url: image.currentSrc,
          lazy: image.loading === "lazy", screens: image.getBoundingClientRect().top / innerHeight })),
      };
    });
    if (url) {
      largest++;
      if (priorities.get(url) !== "High") failures.push(`${label}: ${images.find(image => image.url === url)?.name} is asked for at ${priorities.get(url)} priority`);
    }
    // The logo of the bar comes again in the footer: no file to wait for.
    const here = new Set(images.filter(({ screens }) => screens < 1).map(image => image.url));
    for (const image of images.filter(image => image.screens > 1 && !here.has(image.url))) {
      below++;
      if (!image.lazy) failures.push(`${label}: ${image.name}, ${image.screens.toFixed(1)} screens down, does not wait`);
    }
    await page.context().close();
  });
  assert.ok(largest > 0 && below > 0);
  assert.deepEqual(failures, []);
});

// The browser chooses the file by what `sizes` says, before it knows the layout.
test("every image is asked for at about the size it is drawn at, whatever the window and the screen", async () => {
  const steps = [...imageConfigDefault.imageSizes, ...imageConfigDefault.deviceSizes];
  const failures = [];
  let images = 0;
  const cases = (await sitemapPaths(server.baseUrl)).flatMap(path => [1, 2, 3].map(density => ({ path, density })));
  await forEachOf(cases, async ({ path, density }) => {
    const page = await openPage(browser, server.baseUrl + path, { width: 1440, deviceScaleFactor: density });
    await page.route("**/_next/image*", route => route.abort());
    const widths = { 1: [768, 1023, 1024, 1279, 1280, 1440, 1920], 2: [375, 639, 640, 767, 768, 1023, 1024, 1279, 1280, 1440, 1920], 3: [320, 375, 430] };
    for (const width of widths[density]) {
      await page.setViewportSize({ width, height: 900 });
      const drawn = await page.evaluate(async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const optimized = Array.from(document.images).filter(image => image.srcset.includes("/_next/image"));
        return Promise.all(optimized.map(async image => {
          // A copy chooses anew; the image itself keeps the largest file it has had.
          const copy = new Image();
          copy.sizes = image.sizes;
          copy.srcset = image.srcset;
          await new Promise(resolve => (copy.onerror = resolve));
          const { clientWidth, clientHeight } = image;
          const across = clientHeight * image.getAttribute("width") / image.getAttribute("height");
          const fit = getComputedStyle(image).objectFit;
          return { name: image.alt || image.src, across: fit === "cover" ? Math.max(clientWidth, across) : fit === "contain" ? Math.min(clientWidth, across) : clientWidth,
            asked: Number(new URL(copy.currentSrc).searchParams.get("w")) };
        }));
      });
      for (const { name, across, asked } of drawn) {
        images++;
        const needed = across * density;
        const enough = steps.find(step => step >= needed) ?? steps.at(-1);
        if (asked < needed * 0.75 && asked < steps.at(-1)) failures.push(`${path} @${width}×${density}: ${name} is blurred, ${asked}px for ${Math.round(needed)}px`);
        if (asked > enough && asked > needed * 1.75) failures.push(`${path} @${width}×${density}: ${name} is asked for at ${asked}px for ${Math.round(needed)}px`);
      }
    }
    await page.context().close();
  });
  assert.ok(images > 0);
  assert.deepEqual(failures, []);
});

// Set in its stand-ins (app/styles/typography.css), text takes about the room it takes in its own fonts.
// Not to the pixel: a line may break one word later. But 0.1 is the most that Google calls good, and
// before those stand-ins it was up to 0.16, where a heading took a line more.
test("next to nothing moves when the web fonts come after everything else", async () => {
  const failures = [];
  const cases = (await sitemapPaths(server.baseUrl)).flatMap(path => [360, 375, 768, 1440].map(width => ({ path, width })));
  await forEachOf(cases, async ({ path, width }) => {
    const page = await pageCountingShifts({ width });
    const { promise: released, resolve: release } = Promise.withResolvers();
    const held = [];
    await page.route(/\.woff2/, async route => {
      held.push(route.request().url());
      await released;
      await route.continue();
    });
    await page.goto(server.baseUrl + path, { waitUntil: "domcontentloaded" });
    await page.locator("main h1").first().waitFor();
    // Everything else on the first screen; a lazy image further down is not on its way yet.
    await page.waitForFunction(() => Array.from(document.images).every(image => image.complete || image.loading === "lazy"));
    const before = await movedMore(page, 0.001);
    if (before) failures.push(`${path} @${width}, before its fonts: ${before}`);
    assert.ok(held.length > 0, `${path} asks for no font`);
    release();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => setTimeout(resolve, 150));
    });
    const moved = await movedMore(page, 0.1);
    if (moved) failures.push(`${path} @${width}: ${moved}`);
    await page.context().close();
  });
  assert.deepEqual(failures, []);
});

// A character that Geist and the Chinese subset both lack comes from whatever font the system has, and looks
// different on each; one that a stand-in still draws would have been taken from the site's own font.
test("once they are here, the site's own fonts draw every character of every page", async () => {
  const failures = [];
  let elements = 0;
  await forEachOf([...(await sitemapPaths(server.baseUrl)), "/no-such-page"], async path => {
    const page = await openPage(browser, server.baseUrl + path, { width: 1440 });
    await page.evaluate(() => document.fonts.ready);
    // The nodes are asked about one by one, so React must be done putting the page together.
    await page.evaluate(() => new Promise(resolve => {
      let timer = setTimeout(resolve, 300);
      new MutationObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(resolve, 300);
      }).observe(document.body, { childList: true, subtree: true });
    }));
    // The elements with text of their own; Chromium tells which fonts drew it.
    await page.evaluate(() => {
      for (const element of document.body.querySelectorAll("*")) {
        const own = Array.from(element.childNodes).some(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
        if (own && element.getClientRects().length > 0) element.setAttribute("data-own-text", "");
      }
    });
    const browserSide = await page.context().newCDPSession(page);
    await browserSide.send("DOM.enable");
    await browserSide.send("CSS.enable");
    const { root } = await browserSide.send("DOM.getDocument", { depth: 0 });
    const { nodeIds } = await browserSide.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "[data-own-text]" });
    elements += nodeIds.length;
    for (const nodeId of nodeIds) {
      const { fonts } = await browserSide.send("CSS.getPlatformFontsForNode", { nodeId });
      const others = fonts.filter(font => !font.isCustomFont).map(font => font.familyName);
      if (others.length === 0) continue;
      const { outerHTML } = await browserSide.send("DOM.getOuterHTML", { nodeId });
      failures.push(`${path}: ${others.join(", ")} in ${outerHTML.replace(/<[^>]*>/g, "").slice(0, 40)}`);
    }
    await page.context().close();
  });
  assert.ok(elements > 1000, `${elements} elements with text`);
  assert.deepEqual([...new Set(failures)], []);
});

// Next.js fetches a page ahead when a link to it comes near the window, and a reader may press the link before that is
// done. The React in Next.js 16.2 could then miss that the page had come: on a phone, a quarter of a second after the link
// had come into view, a third to four fifths of the taps on the homepage's first place led to an empty window.
test("a link brings its page whenever it is pressed, also while that page is still being fetched ahead", async () => {
  const failures = [];
  const anyLink = (await sitemapPaths(server.baseUrl)).flatMap(path => [100, 200, 300].map((wait, nth) => ({ path, wait, nth })));
  const firstPlace = [150, 175, 200, 200, 225, 250].map(wait => ({ path: "/", wait, href: "/conference#first-place" }));
  await forEachOf([...anyLink, ...firstPlace], async ({ path, wait, nth, href }) => {
    const page = await openPage(browser, server.baseUrl + path, { width: 390 });
    const phone = await page.context().newCDPSession(page);
    await phone.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await phone.send("Network.enable");
    await phone.send("Network.emulateNetworkConditions", { offline: false, latency: 100, downloadThroughput: 1_200_000, uploadThroughput: 400_000 });
    const link = await page.evaluateHandle(({ nth, href }) => {
      // The pages behind the links further up are here by now.
      const below = Array.from(document.querySelectorAll('main a[href^="/"]:not([target], [download])'))
        .filter(link => link.pathname !== location.pathname && link.getBoundingClientRect().top > innerHeight + 200);
      const link = href ? below.find(link => link.getAttribute("href") === href) : below[nth % below.length];
      link.scrollIntoView({ block: "center", behavior: "instant" });
      window.left = document.querySelector("main");
      return link;
    }, { nth, href });
    const to = await link.evaluate(link => link.pathname);
    await page.waitForTimeout(wait);
    await link.tap();
    await page.waitForFunction(to => {
      const main = document.querySelector("main:not([aria-busy])");
      return location.pathname === to && main && main !== window.left;
    }, to, { timeout: 8000 }).catch(async () => {
      const shown = await page.evaluate(() => (document.querySelector("main") ? document.querySelector("main").innerText.trim().slice(0, 30) || "a skeleton" : "nothing"));
      failures.push(`${path} → ${to}, pressed ${wait} ms after the link came into view: the window shows ${shown}`);
    });
    await page.context().close();
  });
  assert.deepEqual(failures, []);
});

// A link within a page has the browser write the history entry, and Next.js ignores Back to an entry without its state:
// the address changed, and the page on screen stayed until a reload.
const shownHeading = (page) =>
  page.evaluate(
    () => document.querySelector("main:not([aria-busy]) h1")?.textContent ?? (document.querySelector("main") ? "a skeleton" : "nothing"),
  );

test("Back brings the page that the address names, also after a link within that page", async () => {
  const failures = [];
  const paths = await sitemapPaths(server.baseUrl);
  let followed = 0;
  await forEachOf(paths, async path => {
    const page = await openPage(browser, server.baseUrl + path, { width: 390 });
    const heading = page.locator("main:not([aria-busy]) h1");
    const own = await heading.textContent();
    // Back-to-top (#) writes the entry itself, and so do the section navs, which show from 1024px on.
    const within = page.locator('.skip-link, main a[href^="#"]:not([href="#"])').filter({ visible: true });
    const links = await within.count();
    for (let nth = 0; nth < links; nth++) {
      const hash = await within.nth(nth).getAttribute("href");
      await within.nth(nth).press("Enter");
      await page.waitForFunction(hash => location.hash === hash, hash);
      const on = await page.evaluateHandle(paths => Array.from(document.querySelectorAll('main a[href^="/"]'))
        .findLast(link => link.checkVisibility() && link.pathname !== location.pathname && paths.includes(link.pathname)), paths);
      // Focusing a distant link normally scrolls to its section and replaces the hash
      // before Enter. Keep the history entry under test intact (see section-nav.e2e.mjs).
      await on.evaluate(link => link.focus({ preventScroll: true }));
      await page.keyboard.press("Enter");
      await heading.filter({ hasNotText: own }).waitFor();
      await page.goBack();
      followed += 1;
      const back = await heading.filter({ hasText: own }).waitFor({ timeout: 5000 }).then(() => true, () => false);
      if (back && page.url() === server.baseUrl + path + hash) continue;
      failures.push(`${path}${hash}: Back leads to ${page.url().slice(server.baseUrl.length)} and shows ${await shownHeading(page)}`);
      break; // The other links are on the page that did not come.
    }
    await page.context().close();
  });
  assert.deepEqual(failures, []);
  assert.ok(followed > paths.length, `${followed} links within ${paths.length} pages`);
});

test("Back past a link that was pressed before the page's scripts came brings that page, too", async () => {
  const page = await openPage(browser, "about:blank", { width: 390 });
  const scripts = Promise.withResolvers();
  await page.route(/\/_next\/static\/.*\.js/, async route => {
    await scripts.promise;
    await route.continue().catch(() => {}); // the page may be gone
  });
  await page.goto(server.baseUrl, { waitUntil: "commit" });
  const heading = page.locator("main:not([aria-busy]) h1");
  const own = await heading.textContent();
  await page.getByRole("link", { name: "瀏覽精選專案" }).press("Enter");
  assert.equal(await page.evaluate(() => history.state), null, "the link was followed without the scripts");
  scripts.resolve();
  await page.waitForFunction(() => history.state !== null);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => { window.sameDocument = true; });
  await page.locator('main a[href="/llama-marketing-system"]').filter({ visible: true }).first().press("Enter");
  await heading.filter({ hasNotText: own }).waitFor();
  assert.ok(await page.evaluate(() => window.sameDocument), "the router brought the next page");
  await page.evaluate(() => history.go(-2));
  await heading.filter({ hasText: own }).waitFor({ timeout: 5000 }).catch(() => {});
  assert.deepEqual([page.url(), await shownHeading(page)], [`${server.baseUrl}/`, own]);
  await page.context().close();
});

// The bundler makes a file for each set of parts that pages have in common, but in the order of a page's imports:
// the same parts in another order are another file, which the reader downloads again.
test("a reader who has the scripts of one page needs hardly any more for the others", async () => {
  const sizes = new Map();
  const scriptsOf = async path => {
    const names = new Set((await fetchText(server.baseUrl, path)).text.match(/\/_next\/static\/chunks\/[^"\\]+\.js/g));
    for (const name of names) if (!sizes.has(name)) sizes.set(name, gzipSync((await fetchText(server.baseUrl, name)).text).length / 1024);
    return names;
  };
  const home = await scriptsOf("/");
  assert.ok(home.size > 0);
  const failures = [];
  for (const path of await sitemapPaths(server.baseUrl)) {
    const more = Array.from(await scriptsOf(path)).filter(name => !home.has(name));
    const kib = more.reduce((total, name) => total + sizes.get(name), 0);
    if (kib > 5) failures.push(`${path}: ${kib.toFixed(1)} KiB more than the homepage (${more.map(name => `${name.split("/").at(-1)} ${sizes.get(name).toFixed(1)}`).join(", ")})`);
  }
  assert.deepEqual(failures, []);
});
