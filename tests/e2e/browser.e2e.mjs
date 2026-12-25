// Browser properties over every page in the sitemap, at phone and desktop sizes (Chromium via
// Playwright). Each test generalizes a bug fixed before; see docs/TESTING.md for the history.
// Run `npm run build` first; `npm run test:e2e` runs this file.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import fc from "fast-check";
import { laidOut, launchBrowser, nextClientIp, sitemapPaths, startServer } from "./harness.mjs";

const PORT = Number(process.env.E2E_BROWSER_PORT ?? 3101);
const PHONE = { width: 375, height: 844 };
const DESKTOP = { width: 1440, height: 900 };
const VIEWPORTS = { phone: PHONE, desktop: DESKTOP };
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

let server;
let browser;
let paths = [];

before(async () => {
  server = await startServer(PORT);
  browser = await launchBrowser();
  paths = await sitemapPaths(server.baseUrl);
  assert.ok(paths.length >= 9, `sitemap lists ${paths.length} pages`);
});

after(async () => {
  await browser?.close();
  await server?.stop();
});

/** Opens a page in a fresh context with its own client IP, recording errors, CSP reports and requests. */
async function open(path, viewport, { reducedMotion = "reduce", waitUntil = "networkidle" } = {}) {
  const phone = viewport.width < 768;
  const context = await browser.newContext({
    viewport,
    reducedMotion,
    hasTouch: phone,
    isMobile: phone,
    extraHTTPHeaders: { "x-forwarded-for": nextClientIp() },
  });
  const page = await context.newPage();
  const problems = [];
  const requests = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && problems.push(`console: ${message.text()}`));
  page.on("pageerror", (error) => problems.push(`uncaught: ${error.message}`));
  page.on("request", (request) => requests.push(request.url()));
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) =>
      window.__cspViolations.push(`${event.violatedDirective} blocked ${event.blockedURI}`),
    );
  });
  await page.goto(`${server.baseUrl}${path}`, { waitUntil });
  if (waitUntil === "networkidle") await laidOut(page);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return { page, context, problems, requests };
}

/** Waits until scrolling has settled (smooth scrolling, layout after fonts and images). */
async function settle(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        let last = -1;
        let stable = 0;
        const tick = () => {
          stable = window.scrollY === last ? stable + 1 : 0;
          last = window.scrollY;
          if (stable >= 4) resolve(undefined);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

/** Rendered text runs smaller than `min` px (or `minCjk` px when the run contains Chinese). */
function smallTextIn(page, scopeSelector = "body") {
  return page.evaluate((selector) => {
    const scope = document.querySelector(selector);
    if (!scope) return [];
    const cjk = /[㐀-鿿豈-﫿]/;
    const hits = [];
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent.replace(/\s+/g, " ").trim();
      const element = node.parentElement;
      if (!text || !element || element.closest("script, style, noscript, template, .sr-only")) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (box.width < 1 || box.height < 1 || style.visibility === "hidden") continue;
      const size = parseFloat(style.fontSize);
      if (size < 12 || (cjk.test(text) && size < 14)) hits.push(`${size}px "${text.slice(0, 40)}"`);
    }
    return hits;
  }, scopeSelector);
}

/**
 * How the open viewer's image and its frame (the image's padding and border) sit in the stage:
 * how far the frame reaches past the stage's content box, and whether the stage scrolls.
 */
function viewerFit(page) {
  return page.evaluate(() => {
    const image = document.querySelector('[role="dialog"] img');
    const stage = image?.closest("[class*='overflow-auto']");
    if (!image || !stage) return null;
    const style = getComputedStyle(stage);
    const box = stage.getBoundingClientRect();
    const left = box.left + stage.clientLeft + parseFloat(style.paddingLeft);
    const top = box.top + stage.clientTop + parseFloat(style.paddingTop);
    const right = box.left + stage.clientLeft + stage.clientWidth - parseFloat(style.paddingRight);
    const bottom = box.top + stage.clientTop + stage.clientHeight - parseFloat(style.paddingBottom);
    const frame = image.getBoundingClientRect();
    const frameStyle = getComputedStyle(image);
    return {
      overflow: Math.max(left - frame.left, frame.right - right, top - frame.top, frame.bottom - bottom),
      scrolls: stage.scrollWidth > stage.clientWidth + 1 || stage.scrollHeight > stage.clientHeight + 1,
      inset: parseFloat(frameStyle.paddingTop) + parseFloat(frameStyle.borderTopWidth),
    };
  });
}

// ---------------------------------------------------------------------------------------------
// Text size (#13: nothing below 12px; #14: Chinese text at least 14px), including overlays.
// ---------------------------------------------------------------------------------------------

test("no rendered text is below 12px, and no Chinese text below 14px, on any page, drawer or viewer", async () => {
  const failures = [];
  for (const path of paths) {
    for (const [name, viewport] of Object.entries(VIEWPORTS)) {
      const { page, context } = await open(path, viewport);
      for (const hit of await smallTextIn(page)) failures.push(`${path} @${name}: ${hit}`);

      if (name === "phone") {
        const menu = page.locator('button[aria-label="開啟導覽選單"]');
        if (await menu.count()) {
          await menu.first().click();
          for (const hit of await smallTextIn(page, '[role="dialog"]')) failures.push(`${path} drawer: ${hit}`);
          await page.keyboard.press("Escape");
        }
      }

      const viewerButton = page.locator('main button[aria-label^="放大檢視"], main button[aria-label^="查看證書"]');
      if (await viewerButton.count()) {
        await viewerButton.first().scrollIntoViewIfNeeded();
        await viewerButton.first().click();
        await page.locator('[role="dialog"]').first().waitFor();
        await settle(page);
        for (const hit of await smallTextIn(page, '[role="dialog"]')) failures.push(`${path} viewer @${name}: ${hit}`);
      }
      await context.close();
    }
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Pointer cursor on everything clickable (#14: Tailwind v4 resets buttons to the arrow).
// ---------------------------------------------------------------------------------------------

test("no enabled button, link or summary shows the plain arrow cursor", async () => {
  const failures = [];
  for (const path of paths) {
    const { page, context } = await open(path, DESKTOP);
    // Pointer for actions; zoomable images deliberately show zoom-in (#14).
    const wrong = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button:not([disabled]), [role="button"], a[href], summary'))
        .filter((element) => element.getClientRects().length > 0 && !["pointer", "zoom-in"].includes(getComputedStyle(element).cursor))
        .map((element) => `${element.tagName.toLowerCase()} "${(element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 30)}": ${getComputedStyle(element).cursor}`),
    );
    failures.push(...wrong.map((item) => `${path}: ${item}`));
    await context.close();
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Layout across widths (#13: no sideways scrolling; 21054be: one nav at a time, on one line).
// ---------------------------------------------------------------------------------------------

// The homepage has no inline bar: from lg its sticky sidebar lists the sections, one per line.
test("at any width from 320px up: no sideways scrolling, exactly one nav (menu button, inline bar or the homepage's sidebar), and the inline bar on one line", async () => {
  const widths = [320, 360, 390, 768, 1023, 1024, 1280, ...fc.sample(fc.integer({ min: 320, max: 1680 }), { numRuns: 6 })];
  const failures = [];
  for (const path of paths) {
    const { page, context } = await open(path, { width: 1280, height: 900 });
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const layout = await page.evaluate(() => {
        const visible = (element) => Boolean(element) && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
        const track = document.querySelector(".nav-track");
        const links = track ? Array.from(track.querySelectorAll("a")) : [];
        const header = document.querySelector("nav.fixed, header nav, nav");
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          hamburger: visible(document.querySelector('button[aria-label="開啟導覽選單"]')),
          inlineNav: visible(track) || visible(document.querySelector(".side-nav")),
          rows: visible(track) ? new Set(links.filter(visible).map((link) => Math.round(link.getBoundingClientRect().top))).size : 1,
          headerOverflow: header ? header.scrollWidth - header.clientWidth : 0,
        };
      });
      if (layout.overflow > 0) failures.push(`${path} @${width}px scrolls sideways by ${layout.overflow}px`);
      if (layout.hamburger === layout.inlineNav) failures.push(`${path} @${width}px menu button ${layout.hamburger}, inline nav ${layout.inlineNav}`);
      if (layout.inlineNav && layout.rows !== 1) failures.push(`${path} @${width}px inline nav wraps onto ${layout.rows} rows`);
      if (layout.headerOverflow > 0) failures.push(`${path} @${width}px header overflows by ${layout.headerOverflow}px`);
    }
    await context.close();
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Anchors (#13: one offset only; targets land just below the fixed nav; 26edd7f: anchors kept).
// ---------------------------------------------------------------------------------------------

test("every in-page link target exists and lands just below the fixed nav, at phone and desktop size", async () => {
  const targets = new Map(); // page path -> Set of ids linked from anywhere on the site
  for (const path of paths) {
    const { page, context } = await open(path, DESKTOP, { waitUntil: "load" });
    const hrefs = await page.evaluate(() => Array.from(document.querySelectorAll("a[href*='#']"), (link) => link.href));
    for (const href of hrefs) {
      const url = new URL(href);
      if (url.origin !== new URL(server.baseUrl).origin || url.hash.length < 2) continue;
      if (!targets.has(url.pathname)) targets.set(url.pathname, new Set());
      targets.get(url.pathname).add(decodeURIComponent(url.hash.slice(1)));
    }
    await context.close();
  }
  assert.ok(targets.size > 0);

  const failures = [];
  for (const [path, ids] of targets) {
    for (const [name, viewport] of Object.entries(VIEWPORTS)) {
      const { page, context } = await open(path, viewport);
      for (const id of ids) {
        if (id === "content") continue; // The skip link's target is checked by the keyboard test.
        const result = await page.evaluate(async (targetId) => {
          const target = document.getElementById(targetId);
          if (!target) return { missing: true };
          if (target.getClientRects().length === 0) return { hidden: true };
          window.scrollTo(0, 0);
          history.replaceState(null, "", location.pathname);
          location.hash = targetId;
          await new Promise((resolve) => setTimeout(resolve, 50));
          return null;
        }, id);
        if (result?.missing) {
          failures.push(`${path}#${id} is linked but does not exist`);
          continue;
        }
        if (result?.hidden) continue; // Folded away at this size (e.g. older entries behind a toggle).
        await settle(page);
        const landing = await page.evaluate((targetId) => {
          const target = document.getElementById(targetId);
          const nav = Array.from(document.querySelectorAll("nav")).find((element) => getComputedStyle(element).position === "fixed");
          const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
          return {
            top: target.getBoundingClientRect().top,
            padding,
            margin: getComputedStyle(target).scrollMarginTop,
            navBottom: nav ? nav.getBoundingClientRect().bottom : 0,
            atBottom: window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2,
          };
        }, id);
        const where = `${path}#${id} @${name}`;
        if (landing.margin !== "0px") failures.push(`${where} adds scroll-margin-top ${landing.margin} on top of scroll-padding-top`);
        if (landing.top < landing.navBottom - 1) failures.push(`${where} lands under the nav (top ${landing.top}, nav bottom ${landing.navBottom})`);
        if (!landing.atBottom && Math.abs(landing.top - landing.padding) > 2) failures.push(`${where} lands at ${landing.top}px, expected ${landing.padding}px`);
      }
      await context.close();
    }
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Links (#13/cb9edfd: files and other sites open in a new tab and are never prefetched).
// ---------------------------------------------------------------------------------------------

test("files and other sites open in a new tab (or download), and no PDF is fetched before a click", async () => {
  const failures = [];
  for (const path of paths) {
    const { page, context, requests } = await open(path, PHONE);
    const links = await page.evaluate(() =>
      Array.from(document.querySelectorAll("a[href]"), (link) => ({
        href: link.getAttribute("href"),
        target: link.getAttribute("target"),
        rel: link.getAttribute("rel") ?? "",
        download: link.hasAttribute("download"),
      })),
    );
    for (const link of links) {
      const file = /\.pdf(?:[?#]|$)/i.test(link.href);
      const offSite = /^https?:/i.test(link.href);
      if (!file && !offSite) continue;
      if (link.download && file) continue;
      if (link.target !== "_blank") failures.push(`${path}: ${link.href} opens in the same tab`);
      if (!/\bnoopener\b/.test(link.rel)) failures.push(`${path}: ${link.href} lacks rel=noopener`);
    }
    // Scroll through the page so every link enters the viewport (next/link prefetches on sight).
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += PHONE.height * 0.8) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(60);
    }
    await page.waitForLoadState("networkidle");
    for (const url of requests) if (/\.pdf(?:[?#]|$)/i.test(url)) failures.push(`${path}: ${url} was fetched without a click`);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Runtime health (#15/#16: strict CSP, self-hosted fonts): no errors, CSP reports or third parties.
// ---------------------------------------------------------------------------------------------

test("no console errors, CSP violations or third-party requests on any page", async () => {
  const failures = [];
  const origin = new URL(server.baseUrl).origin;
  for (const path of paths) {
    for (const viewport of [PHONE, DESKTOP]) {
      const { page, context, problems, requests } = await open(path, viewport);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForLoadState("networkidle");
      const violations = await page.evaluate(() => window.__cspViolations);
      failures.push(...problems.map((problem) => `${path}: ${problem}`));
      failures.push(...violations.map((violation) => `${path}: CSP ${violation}`));
      for (const url of requests) {
        if (!url.startsWith("data:") && !url.startsWith("blob:") && new URL(url).origin !== origin) {
          failures.push(`${path}: third-party request ${url}`);
        }
      }
      await context.close();
    }
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Accessibility (#13/#14 reached zero axe violations on every page; keep it there).
// ---------------------------------------------------------------------------------------------

test("axe finds no WCAG 2.2 A/AA violations on any page, at phone or desktop size", async () => {
  const failures = [];
  for (const path of paths) {
    for (const [name, viewport] of Object.entries(VIEWPORTS)) {
      const { page, context } = await open(path, viewport);
      await page.evaluate(axeSource);
      const violations = await page.evaluate(async () => {
        // Let reveal animations finish so contrast is measured on the final colours.
        await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => undefined)));
        const result = await window.axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
        });
        return result.violations.map((violation) => ({
          id: violation.id,
          nodes: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
          count: violation.nodes.length,
        }));
      });
      for (const violation of violations) {
        failures.push(`${path} @${name}: ${violation.id} ×${violation.count} (${violation.nodes.join(" | ")})`);
      }
      await context.close();
    }
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Hero (#13): it slides in without fading, so the headline paints at once (LCP).
// ---------------------------------------------------------------------------------------------

test("nothing in the first screen starts transparent: the hero slides in without fading", async () => {
  const failures = [];
  for (const path of paths) {
    for (const viewport of [PHONE, DESKTOP]) {
      const { page, context } = await open(path, viewport, { reducedMotion: "no-preference", waitUntil: "domcontentloaded" });
      const fading = await page.evaluate(() => {
        const inFirstScreen = (element) => {
          const box = element.getBoundingClientRect();
          return box.bottom > 0 && box.top < window.innerHeight && box.width > 0;
        };
        const hits = [];
        for (const animation of document.getAnimations()) {
          const target = animation.effect?.target;
          if (!(target instanceof Element) || !inFirstScreen(target) || !target.textContent?.trim()) continue;
          const keyframes = animation.effect.getKeyframes();
          if (keyframes.some((frame) => frame.opacity !== undefined && Number(frame.opacity) < 1)) {
            hits.push(`${target.tagName.toLowerCase()}.${String(target.className).slice(0, 40)}`);
          }
        }
        const heading = document.querySelector("h1");
        for (let element = heading; element; element = element.parentElement) {
          if (Number(getComputedStyle(element).opacity) < 1) hits.push(`h1 ancestor ${element.tagName.toLowerCase()} opacity ${getComputedStyle(element).opacity}`);
        }
        return hits;
      });
      failures.push(...fading.map((hit) => `${path} @${viewport.width}px: ${hit}`));
      await context.close();
    }
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Section highlighting (11c07f9) and back-to-top (f78fe91, #14) on real pages.
// ---------------------------------------------------------------------------------------------

test("section nav: highlights the section under the reading line (none on the hero, the last at the end), never moving back while scrolling down", async () => {
  const failures = [];
  for (const path of paths) {
    const { page, context } = await open(path, DESKTOP);
    const hasNav = await page.locator(".nav-track a, .side-nav a").count();
    if (!hasNav) {
      await context.close();
      continue;
    }
    const current = () =>
      page.evaluate(() => Array.from(document.querySelectorAll(".nav-track a, .side-nav a")).findIndex((link) => link.getAttribute("aria-current") === "true"));
    await page.waitForTimeout(150);
    const firstTop = await page.evaluate(() => {
      const first = document.querySelector(document.querySelector(".nav-track a, .side-nav a").getAttribute("href"));
      return first ? first.getBoundingClientRect().top / window.innerHeight : 0;
    });
    if (firstTop > 0.45 && (await current()) !== -1) failures.push(`${path}: a section is highlighted above the first section`);

    const height = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    const stops = fc.sample(fc.integer({ min: 0, max: height }), { numRuns: 12 }).sort((a, b) => a - b);
    let previous = -1;
    for (const y of [...stops, height]) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await settle(page);
      await page.waitForTimeout(80);
      const index = await current();
      if (index < previous) failures.push(`${path}: highlight moved back from ${previous} to ${index} at y=${y}`);
      previous = Math.max(previous, index);
      // The reading-line rule (lib/ui.ts), computed here from the layout: the drawer uses it too,
      // so the inline nav (or the homepage's sidebar) and the drawer always agree.
      const expected = await page.evaluate(() => {
        const sections = Array.from(document.querySelectorAll(".nav-track a, .side-nav a"), (link) => document.querySelector(link.getAttribute("href")));
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24) return sections.length - 1;
        return sections.reduce((found, section, index) => (section && section.getBoundingClientRect().top <= window.innerHeight * 0.35 ? index : found), -1);
      });
      if (index !== expected) failures.push(`${path}: at y=${y} the nav highlights ${index}, the reader is in ${expected}`);
    }
    const last = await page.evaluate(() => document.querySelectorAll(".nav-track a, .side-nav a").length - 1);
    if ((await current()) !== last) failures.push(`${path}: last section not highlighted at the end of the page`);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

// A click scrolls past the sections in between. The highlight used to run through them after the page,
// and two rows of the sidebar looked current at once, the old one's long rule still shrinking.
test("section nav: a click moves the highlight once, straight to its section, and the next scroll gives it back to the reading line", async () => {
  const failures = [];
  await Promise.all(
    ["/", "/llama-marketing-system"].map(async (path) => {
      const { page, context } = await open(path, DESKTOP, { reducedMotion: "no-preference" });
      const links = page.locator(".nav-track a, .side-nav a");
      const last = (await links.count()) - 1;
      await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll(".nav-track a, .side-nav a"));
        const current = () => links.flatMap((link, index) => (link.getAttribute("aria-current") === "true" ? [index] : [])).join("+") || "none";
        window.__highlights = [current()];
        new MutationObserver(() => current() !== window.__highlights.at(-1) && window.__highlights.push(current())).observe(document.querySelector("main"), {
          attributes: true,
          attributeFilter: ["aria-current"],
          subtree: true,
        });
      });
      for (const index of [last, 0, Math.ceil(last / 2)]) {
        await page.evaluate(() => (window.__highlights = window.__highlights.slice(-1)));
        await links.nth(index).click();
        await page.waitForFunction((href) => {
          const { top } = document.querySelector(href).getBoundingClientRect();
          const landing = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
          return Math.abs(top - landing) < 2 || window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
        }, await links.nth(index).getAttribute("href"));
        await settle(page);
        await page.waitForTimeout(250);
        const highlights = await page.evaluate(() => window.__highlights);
        if (highlights.length !== 2 || highlights[1] !== String(index)) failures.push(`${path}: a click on link ${index} moved the highlight ${highlights.join(" → ")}`);
      }

      await page.mouse.move(1000, 450);
      await page.mouse.wheel(0, 1400);
      await page.waitForTimeout(150);
      await settle(page);
      await page.waitForTimeout(150);
      const { found, expected } = await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll(".nav-track a, .side-nav a"));
        const tops = links.map((link) => document.querySelector(link.getAttribute("href")).getBoundingClientRect().top);
        const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;
        return {
          found: links.findIndex((link) => link.getAttribute("aria-current") === "true"),
          expected: atEnd ? links.length - 1 : tops.findLastIndex((top) => top <= window.innerHeight * 0.35),
        };
      });
      if (found !== expected) failures.push(`${path}: scrolled by hand after a click, the nav highlights ${found}, the reader is in ${expected}`);
      await context.close();
    }),
  );
  assert.deepEqual(failures, []);
});

test("the sidebar nav's rows change whole, and one goes out no slower than the next lights up", async () => {
  const { page, context } = await open("/", DESKTOP, { reducedMotion: "no-preference" });
  const rows = await page.evaluate(() => {
    const longest = (element) => Math.max(...getComputedStyle(element).transitionDuration.split(",").map((time) => parseFloat(time) * (time.trim().endsWith("ms") ? 1 : 1000)));
    return Array.from(document.querySelectorAll(".side-nav a"), (link) => ({
      current: link.getAttribute("aria-current") === "true",
      times: [link, ...link.querySelectorAll(".side-nav-index, .side-nav-rule, .side-nav-label")].map(longest),
    }));
  });
  await context.close();
  const lit = rows.filter((row) => row.current);
  assert.equal(lit.length, 1);
  for (const { times } of rows) {
    assert.equal(times.length, 4);
    assert.equal(new Set(times).size, 1, `a row's colour, number, rule and label take ${times}ms`);
  }
  for (const { times } of rows.filter((row) => !row.current)) assert.ok(times[0] > 0 && times[0] <= lit[0].times[0], `${times[0]}ms to go out, ${lit[0].times[0]}ms to light up`);
});

// The homepage's split layout: from lg the identity column is sticky and one window tall. On
// windows from 1024 × 768 (and 1366 × 657, a laptop's browser window) its nav, its social row and
// its copyright must stay whole in the window, wherever the page is scrolled.
test("from 1024px the homepage's sidebar stays put while the page scrolls, its nav and social links whole in the window, and a nav click lands its section", async () => {
  const failures = [];
  for (const viewport of [DESKTOP, { width: 1366, height: 657 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
    const { page, context } = await open("/", viewport);
    const where = `@${viewport.width}x${viewport.height}`;
    const end = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    for (const y of [0, Math.round(end / 3), Math.round((end * 2) / 3), end]) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await settle(page);
      const state = await page.evaluate(() => {
        const sidebar = document.querySelector(".home-sidebar");
        const parts = [
          ...Array.from(sidebar.querySelectorAll(".side-nav a"), (link) => ({ what: link.textContent.trim(), element: link })),
          ...Array.from(sidebar.querySelectorAll('[aria-label="社群連結"] a, [aria-label="社群連結"] button'), (control) => ({ what: control.getAttribute("aria-label"), element: control })),
          ...Array.from(sidebar.querySelectorAll("p"), (line) => ({ what: line.textContent.trim().slice(0, 24), element: line })).filter(({ what }) => what.startsWith("©")),
        ];
        return {
          top: sidebar.getBoundingClientRect().top,
          scrolls: sidebar.scrollHeight > sidebar.clientHeight,
          count: parts.length,
          clipped: parts
            .filter(({ element }) => {
              const box = element.getBoundingClientRect();
              return box.height === 0 || box.top < 0 || box.bottom > window.innerHeight;
            })
            .map(({ what }) => what),
        };
      });
      if (Math.abs(state.top) > 0.5) failures.push(`${where} y=${y}: the sidebar moved to ${state.top}px`);
      if (state.scrolls) failures.push(`${where} y=${y}: the sidebar overflows and scrolls`);
      if (state.count < 11) failures.push(`${where} y=${y}: ${state.count} nav, social and copyright parts, expected 7 + 3 + 1`);
      for (const what of state.clipped) failures.push(`${where} y=${y}: "${what}" is cut off by the window`);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await settle(page);
    await page.locator(".side-nav a", { hasText: "Experience" }).click();
    await settle(page);
    await page.waitForTimeout(100);
    const landed = await page.evaluate(() => ({
      top: document.querySelector("#experience").getBoundingClientRect().top,
      padding: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0,
      current: document.querySelector('.side-nav a[aria-current="true"]')?.textContent.trim(),
      hash: location.hash,
    }));
    if (Math.abs(landed.top - landed.padding) > 2) failures.push(`${where}: Experience landed at ${landed.top}px, expected ${landed.padding}px`);
    if (!landed.current?.endsWith("Experience")) failures.push(`${where}: after the click the nav highlights ${landed.current}`);
    if (landed.hash !== "#experience") failures.push(`${where}: the URL ends with "${landed.hash}", not #experience`);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

test("back-to-top: hidden on the first screen and while reading down, shown when scrolling up and at the end", async () => {
  const failures = [];
  for (const path of paths) {
    const { page, context } = await open(path, PHONE);
    const button = page.locator('a[aria-label="回到頁面頂端"]');
    if (!(await button.count())) {
      await context.close();
      continue;
    }
    const shown = async () => (await button.getAttribute("aria-hidden")) !== "true";
    const scrollTo = async (y) => {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await settle(page);
      await page.waitForTimeout(50);
    };
    const end = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    if (end < PHONE.height * 2) {
      await context.close();
      continue;
    }
    if (await shown()) failures.push(`${path}: shown on the first screen`);
    await scrollTo(PHONE.height * 1.2);
    await scrollTo(PHONE.height * 1.6);
    if (await shown()) failures.push(`${path}: shown while scrolling down`);
    await scrollTo(PHONE.height * 1.3);
    if (!(await shown())) failures.push(`${path}: hidden while scrolling up`);
    await scrollTo(end);
    if (!(await shown())) failures.push(`${path}: hidden at the end of the page`);
    await scrollTo(0);
    if (await shown()) failures.push(`${path}: still shown back on the first screen`);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Keyboard and viewer (#13): skip link, focus trap, Esc, and the phone opening zoom.
// ---------------------------------------------------------------------------------------------

test("the first Tab reaches the skip link, which moves focus to the content", async () => {
  const failures = [];
  for (const path of paths) {
    const { page, context } = await open(path, DESKTOP);
    await page.keyboard.press("Tab");
    const first = await page.evaluate(() => document.activeElement?.getAttribute("href"));
    if (first !== "#content") failures.push(`${path}: first Tab focuses ${first}`);
    await page.keyboard.press("Enter");
    await settle(page);
    const focused = await page.evaluate(() => document.activeElement?.id);
    if (focused !== "content") failures.push(`${path}: skip link moved focus to #${focused}`);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

test("image viewer: traps focus, closes on Esc back to its button, and on a phone opens wide images filling the height", async () => {
  const failures = [];
  let checkedWide = 0;
  for (const path of paths) {
    const { page, context } = await open(path, PHONE);
    const buttons = page.locator('main button[aria-label^="放大檢視"], main button[aria-label^="查看證書"]');
    const count = await buttons.count();
    for (let index = 0; index < count; index += 1) {
      const trigger = buttons.nth(index);
      if (!(await trigger.isVisible())) continue;
      await trigger.scrollIntoViewIfNeeded();
      await trigger.click();
      const dialog = page.locator('[role="dialog"]').first();
      await dialog.locator("img").waitFor();
      await settle(page);
      await page.waitForTimeout(100);
      const geometry = await page.evaluate(() => {
        const image = document.querySelector('[role="dialog"] img');
        const stage = image?.closest("[class*='overflow-auto']");
        if (!image || !stage) return null;
        const style = getComputedStyle(stage);
        const frame = getComputedStyle(image);
        return {
          ratio: image.naturalWidth / image.naturalHeight,
          // The image with its frame (its padding and border).
          imageHeight: image.getBoundingClientRect().height,
          inset: parseFloat(frame.paddingTop) + parseFloat(frame.borderTopWidth),
          // The room for the image is the stage's content box (inside its padding).
          stageWidth: stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
          stageHeight: stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom),
        };
      });
      // The picture itself has the stage less its frame on each side.
      const room = geometry && { width: geometry.stageWidth - 2 * geometry.inset, height: geometry.stageHeight - 2 * geometry.inset };
      if (geometry && geometry.ratio > room.width / room.height) {
        checkedWide += 1;
        const fit = Math.min(room.width, Math.floor(room.height * geometry.ratio));
        const expected = Math.min(geometry.stageHeight, (3 * fit) / geometry.ratio + 2 * geometry.inset);
        if (geometry.imageHeight < expected - 2) {
          failures.push(`${path} viewer ${index}: wide image opens ${Math.round(geometry.imageHeight)}px tall, expected ~${Math.round(expected)}px`);
        }
      }
      // 符合畫面 (0) shows the whole image, its frame included, without scrolling.
      await page.keyboard.press("0");
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const fitted = await viewerFit(page);
      if (fitted && (fitted.overflow > 1 || fitted.scrolls)) {
        failures.push(`${path} viewer ${index}: at fit the framed image reaches ${fitted.overflow.toFixed(1)}px past the stage${fitted.scrolls ? " and the stage scrolls" : ""}`);
      }
      if (fitted && !(fitted.inset > 0)) failures.push(`${path} viewer ${index}: the image has no frame`);
      for (let step = 0; step < 12; step += 1) {
        await page.keyboard.press("Tab");
        const inside = await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')));
        if (!inside) {
          failures.push(`${path} viewer ${index}: Tab left the dialog`);
          break;
        }
      }
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
      const returned = await trigger.evaluate((element) => element === document.activeElement);
      if (!returned) failures.push(`${path} viewer ${index}: focus not returned to its button`);
    }
    await context.close();
  }
  assert.ok(checkedWide > 0, "expected at least one wide image in a viewer");
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Home specifics: contact email on one line (#13), skill chips stay put on a phone (#14), the skill
// selected on load (server-rendered, no scrolling, not cleared by the Esc that closes a dialog).
// ---------------------------------------------------------------------------------------------

test("the contact email stays on one line at every width from 360px", async () => {
  const failures = [];
  const { page, context } = await open("/", { width: 360, height: 800 });
  for (const width of [360, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const lines = await page.evaluate(async () => {
      document.querySelector("#contact")?.scrollIntoView();
      await new Promise((resolve) => setTimeout(resolve, 150));
      const walker = document.createTreeWalker(document.querySelector("#contact") ?? document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(node.textContent.trim())) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        return new Set(Array.from(range.getClientRects(), (rect) => Math.round(rect.top))).size;
      }
      return 0;
    });
    if (lines !== 1) failures.push(`@${width}px the email spans ${lines} line(s)`);
  }
  await context.close();
  assert.deepEqual(failures, []);
});

test("on a phone, tapping a skill keeps the chip in place and brings every matching work into view", async () => {
  const failures = [];
  const { page, context } = await open("/", PHONE);
  const chips = page.locator("#skills button[aria-pressed]");
  const count = await chips.count();
  assert.ok(count > 10, `found ${count} skill chips`);
  // A skill is selected on load, with its card's list open. The first pick is the first chip of
  // the last card, tapped while that list is still open above it: closing it would pull the chip
  // up. Its second tap clears the selection, so every random pick starts from none.
  const lastCardChip = await chips.evaluateAll((elements) => {
    const cards = elements.map((element) => element.closest("article"));
    return cards.indexOf(cards[cards.length - 1]);
  });
  const picks = [lastCardChip, ...fc.sample(fc.integer({ min: 0, max: count - 1 }), { numRuns: 6 })];
  for (const index of new Set(picks)) {
    const chip = chips.nth(index);
    await chip.scrollIntoViewIfNeeded();
    await settle(page);
    const before = await chip.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    await chip.tap();
    await settle(page);
    await page.waitForTimeout(400);
    await settle(page);
    const after = await chip.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    if (Math.abs(after - before) > 1) failures.push(`chip ${index} moved by ${after - before}px`);
    const list = await chip.evaluate((element) => {
      let card = element.parentElement;
      while (card && !card.querySelector('ul[id^="skill-works-"]')) card = card.parentElement;
      const box = card?.querySelector('ul[id^="skill-works-"]')?.getBoundingClientRect();
      return box ? { top: box.top, bottom: box.bottom, viewport: window.innerHeight } : null;
    });
    if (!list) failures.push(`chip ${index}: no "used in" list found`);
    else if (list.bottom - list.top <= list.viewport && (list.top < 0 || list.bottom > list.viewport + 1)) {
      failures.push(`chip ${index}: its works list is off screen (${Math.round(list.top)}–${Math.round(list.bottom)}px)`);
    }
    await chip.tap(); // Unpin before the next pick.
    await settle(page);
  }
  await context.close();
  assert.deepEqual(failures, []);
});

/** The pressed skill chips, the skills helper text and the "N 件相關" count on the pressed chip's card. */
function skillSelection(page) {
  return page.evaluate(() => {
    const chips = Array.from(document.querySelectorAll('#skills button[aria-pressed="true"]'));
    const card = chips[0]?.closest("article");
    return {
      pressed: chips.map((chip) => chip.textContent.trim()),
      helper: document.querySelector("#skills [aria-live]")?.textContent.replace(/\s+/g, " ").trim() ?? "",
      badge: card?.textContent.match(/(\d+) 件相關/)?.[1] ?? null,
    };
  });
}

test("a skill is selected in the server-rendered page, its works counted, and loading never scrolls the page", async () => {
  const failures = [];
  // Without JavaScript the page is the server's HTML: the selection must already be in it (no flash).
  const noScript = await browser.newContext({ viewport: PHONE, javaScriptEnabled: false, extraHTTPHeaders: { "x-forwarded-for": nextClientIp() } });
  const html = await noScript.newPage();
  await html.goto(`${server.baseUrl}/`, { waitUntil: "load" });
  const served = await skillSelection(html);
  if (served.pressed.length !== 1) failures.push(`server HTML: ${served.pressed.length} skills pressed, expected 1`);
  const count = served.helper.match(/目前篩選：(.+?)（(\d+) 件相關作品）/);
  if (!count || count[1] !== served.pressed[0] || Number(count[2]) < 1) failures.push(`server HTML: helper "${served.helper}" does not name the pressed skill and its works`);
  else if (served.badge !== count[2]) failures.push(`server HTML: its card counts ${served.badge} works, the helper ${count[2]}`);
  // The email row is a button until the address is assembled in the browser; mailto: leaves the page, so ↗ from the start.
  const maskedArrow = await html.locator('#contact button[aria-label="顯示 Email 地址"] .arrow-icon').getAttribute("data-icon");
  if (maskedArrow !== "external") failures.push(`server HTML: the email row's arrow is "${maskedArrow}", expected "external"`);
  await noScript.close();

  // On a phone, with motion allowed: the selection made on load must not scroll to its works.
  const { page, context } = await open("/", PHONE, { reducedMotion: "no-preference" });
  await page.waitForTimeout(800);
  const scrollY = await page.evaluate(() => window.scrollY);
  if (scrollY !== 0) failures.push(`the page scrolled to ${scrollY}px on load`);
  const hydrated = await skillSelection(page);
  if (hydrated.pressed.join() !== served.pressed.join()) failures.push(`after hydration "${hydrated.pressed}" is pressed, the server sent "${served.pressed}"`);
  const emailArrow = await page.locator('#contact a[href^="mailto:"] .arrow-icon').getAttribute("data-icon");
  if (emailArrow !== "external") failures.push(`the email link's arrow is "${emailArrow}", expected "external"`);
  await context.close();
  assert.deepEqual(failures, []);
});

test("Esc that closes the menu drawer or an image viewer leaves the selected skill alone; Esc on its own clears it", async () => {
  const failures = [];
  const pressed = async (page) => (await skillSelection(page)).pressed.join();

  // The skill's Esc listener is added on load, before the dialog's: the dialog's preventDefault()
  // comes too late for it, so it has to notice the open dialog itself.
  const phone = await open("/", PHONE);
  const selected = await pressed(phone.page);
  assert.ok(selected, "no skill is selected on load");
  await phone.page.locator('button[aria-label="開啟導覽選單"]').click();
  const drawer = phone.page.locator('[role="dialog"]');
  await drawer.waitFor();
  await phone.page.keyboard.press("Escape");
  await drawer.waitFor({ state: "detached" });
  const afterDrawer = await pressed(phone.page);
  if (afterDrawer !== selected) failures.push(`closing the drawer with Esc changed the selected skill from "${selected}" to "${afterDrawer}"`);
  await phone.context.close();

  const desktop = await open("/", DESKTOP);
  const trigger = desktop.page.locator('main button[aria-label^="放大檢視"], main button[aria-label^="查看證書"]').first();
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  const viewer = desktop.page.locator('[role="dialog"]').first();
  await viewer.waitFor();
  await desktop.page.keyboard.press("Escape");
  await viewer.waitFor({ state: "detached" });
  const afterViewer = await pressed(desktop.page);
  if (afterViewer !== selected) failures.push(`closing the image viewer with Esc changed the selected skill from "${selected}" to "${afterViewer}"`);
  await desktop.page.keyboard.press("Escape");
  const cleared = await desktop.page
    .waitForFunction(() => !document.querySelector('#skills button[aria-pressed="true"]'), null, { timeout: 2000 })
    .then(() => true, () => false);
  if (!cleared) failures.push(`Esc with no dialog open left "${await pressed(desktop.page)}" selected`);
  await desktop.context.close();
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Back-to-top vs the footer: at the end of the page it is always shown, in the bottom-right corner.
// ---------------------------------------------------------------------------------------------

// From lg the homepage has no footer (its sidebar holds the links and the copyright), so the page
// ends with the Contact panel: the button keeps clear of that, and of the sidebar, instead.
test("at the end of the homepage, back-to-top keeps at least 24px clear of every footer (or, from lg, Contact and sidebar) link and line of text", async () => {
  const failures = [];
  for (const viewport of [DESKTOP, { width: 1280, height: 900 }, { width: 1024, height: 900 }, { width: 768, height: 1024 }, PHONE, { width: 375, height: 812 }, { width: 320, height: 700 }]) {
    const { page, context } = await open("/", viewport);
    for (let step = 0; step < 2; step += 1) {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await settle(page);
    }
    const shown = await page
      .waitForFunction(() => document.querySelector('a[aria-label="回到頁面頂端"]')?.getAttribute("aria-hidden") === "false", null, { timeout: 2000 })
      .then(() => true, () => false);
    if (!shown) {
      failures.push(`@${viewport.width}px back-to-top is hidden at the end of the page`);
      await context.close();
      continue;
    }
    const closest = await page.evaluate(() => {
      const button = document.querySelector('a[aria-label="回到頁面頂端"]').getBoundingClientRect();
      const footer = document.querySelector("footer");
      const scopes = footer?.checkVisibility() ? [footer] : [document.querySelector("#contact"), document.querySelector(".home-sidebar")];
      const boxes = [];
      for (const scope of scopes) {
        const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const rect of range.getClientRects()) boxes.push({ what: `"${node.textContent.trim().slice(0, 24)}"`, rect });
        }
        for (const element of scope.querySelectorAll("a, img, button")) {
          boxes.push({ what: `<${element.tagName.toLowerCase()}> "${(element.textContent || element.getAttribute("alt") || "").trim().slice(0, 24)}"`, rect: element.getBoundingClientRect() });
        }
      }
      let found = null;
      for (const { what, rect } of boxes) {
        if (rect.width === 0 || rect.height === 0) continue;
        // How far apart the two boxes are along the axis that separates them most (negative: they overlap).
        const gap = Math.max(rect.left - button.right, button.left - rect.right, rect.top - button.bottom, button.top - rect.bottom);
        if (!found || gap < found.gap) found = { what, gap };
      }
      return found;
    });
    // 24px, less up to 1px lost to rounding: the page's scroll range is whole pixels, its layout is
    // not (at 320px the page is 16437.09px tall, so its end sits 0.09px below the window).
    if (!closest) failures.push(`@${viewport.width}px nothing to measure back-to-top against`);
    else if (closest.gap < 23) failures.push(`@${viewport.width}px back-to-top is ${closest.gap.toFixed(1)}px from ${closest.what}`);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

test("at the end of a detail page, back-to-top keeps at least 24px clear of the closing panel and its links", async () => {
  const failures = [];
  // Every detail page shares this frame; /honor-student uses its wide column.
  for (const path of ["/marketing-automation", "/honor-student"]) {
    for (const viewport of [DESKTOP, { width: 1280, height: 900 }, { width: 1024, height: 900 }, { width: 768, height: 1024 }, PHONE, { width: 375, height: 812 }, { width: 320, height: 700 }]) {
      const { page, context } = await open(path, viewport);
      for (let step = 0; step < 2; step += 1) {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await settle(page);
      }
      const shown = await page
        .waitForFunction(() => document.querySelector('a[aria-label="回到頁面頂端"]')?.getAttribute("aria-hidden") === "false", null, { timeout: 2000 })
        .then(() => true, () => false);
      if (!shown) {
        failures.push(`${path} @${viewport.width}px: back-to-top is hidden at the end of the page`);
        await context.close();
        continue;
      }
      const closest = await page.evaluate(() => {
        const button = document.querySelector('a[aria-label="回到頁面頂端"]').getBoundingClientRect();
        const section = document.querySelector('section[aria-labelledby="keep-exploring"]');
        const gap = (rect) => Math.max(rect.left - button.right, button.left - rect.right, rect.top - button.bottom, button.top - rect.bottom);
        const boxes = Array.from(section.querySelectorAll(".surface-panel, a"), (element) => ({
          what: element.matches("a") ? `<a> "${element.textContent.trim().slice(0, 16)}"` : "the Next step panel",
          gap: gap(element.getBoundingClientRect()),
        }));
        return boxes.sort((a, b) => a.gap - b.gap)[0];
      });
      // 24px, less up to 1px lost to rounding: the page's scroll range is whole pixels, its layout is not.
      if (closest.gap < 23) failures.push(`${path} @${viewport.width}px: back-to-top is ${closest.gap.toFixed(1)}px from ${closest.what}`);
      await context.close();
    }
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Links into another page's section: every page streams in behind the loading skeleton, so a
// #hash target is not there when Next.js (after a click) or the browser (on a full load) first
// looks for it; ScrollToHash lands the page once its content is in.
// ---------------------------------------------------------------------------------------------

test("a link to a section of another page lands on that section, whether followed or opened directly", async () => {
  const failures = [];
  // Where the target is now: null until it is revealed (streamed content waits in a hidden container).
  const spot = (page, id) =>
    page.evaluate((targetId) => {
      const target = document.getElementById(targetId);
      if (!target || target.getClientRects().length === 0) return null;
      const top = target.getBoundingClientRect().top;
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      return { top, padding, landed: atBottom || Math.abs(top - padding) <= 2 };
    }, id);
  // The page must land on the target within a few seconds (after hydration at the latest) and stay there.
  const check = async (where, page, id) => {
    const landed = await page
      .waitForFunction(
        (targetId) => {
          const target = document.getElementById(targetId);
          if (!target || target.getClientRects().length === 0) return false;
          const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
          const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
          return atBottom || Math.abs(target.getBoundingClientRect().top - padding) <= 2;
        },
        id,
        { timeout: 5000 },
      )
      .then(() => true, () => false);
    await settle(page);
    await page.waitForTimeout(500);
    const now = await spot(page, id);
    if (!now) failures.push(`${where}: the target is missing or hidden`);
    else if (!landed || !now.landed) failures.push(`${where}: ${landed ? "moved away to" : "lands at"} ${Math.round(now.top)}px, expected ${now.padding}px`);
  };

  // Followed: the way back from a detail page, its 聯絡我 button, and a homepage link into a detail page.
  for (const [from, href, viewport] of [
    ["/marketing-automation", "/#projects", DESKTOP],
    ["/student-association", "/#student-association", DESKTOP],
    ["/database-design-tutoring", "/#experience", PHONE],
    ["/marketing-automation", "/#contact", PHONE],
    ["/", "/conference#first-place", DESKTOP],
  ]) {
    const { page, context } = await open(from, viewport);
    const [pathname, id] = href.split("#");
    const link = page.locator(`a[href="${href}"]:visible`).first();
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await page.waitForURL((url) => url.pathname === pathname && url.hash === `#${id}`);
    await check(`${from} → ${href} @${viewport.width}px`, page, id);
    await context.close();
  }

  // Opened directly: a shared link or a new tab.
  for (const href of ["/#projects", "/#student-association", "/conference#first-place", "/llama-marketing-system#role"]) {
    const { page, context } = await open(href, DESKTOP, { waitUntil: "load" });
    await check(`${href} opened directly`, page, href.split("#")[1]);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

test("Back after reading down the homepage returns to the same place, not to a section, with the timeline as the reader left it", async () => {
  const failures = [];
  // Both links are in entries 全部 folds away: the reader opens them with the list's button, or with a filter.
  const cases = [
    { reveal: "展開其餘", href: "/database-design-tutoring" },
    { reveal: "教學與分享", href: "/student-association" },
  ];
  for (const [name, viewport] of Object.entries(VIEWPORTS)) {
    for (const { reveal, href } of cases) {
      const { page, context } = await open("/", viewport);
      const label = `${name}, ${reveal} → ${href}`;
      await page.locator("#experience button", { hasText: reveal }).first().click();
      const link = page.locator(`#experience a[href="${href}"]`).first();
      await link.scrollIntoViewIfNeeded();
      await settle(page);
      // Exercise Back with the hash already synced, while the entry itself is well below it.
      await page.waitForURL(url => url.hash === "#experience", { timeout: 5000 });
      const before = await page.evaluate(() => window.scrollY);
      const linkTop = await link.evaluate((element) => element.getBoundingClientRect().top);
      await link.click();
      await page.waitForURL((url) => url.pathname === href);
      await settle(page);
      await page.goBack();
      await page.waitForURL((url) => url.pathname === "/");
      await page.waitForFunction(() => document.getElementById("experience") !== null);
      await settle(page);
      const after = await page.evaluate(() => window.scrollY);
      if (Math.abs(after - before) > 2) failures.push(`${label}: Back restored ${after}px, expected ${before}px`);
      // The same scroll position must show the same entries: the one followed is where it was.
      const linkAfter = await link.evaluate((element) => (element.checkVisibility() ? element.getBoundingClientRect().top : null));
      if (linkAfter === null || Math.abs(linkAfter - linkTop) > 2) {
        failures.push(`${label}: the entry followed is ${linkAfter === null ? "folded away" : `at ${linkAfter}px, not ${linkTop}px`}`);
      }
      // A page load starts again from the server's view: 全部, folded.
      await page.reload();
      await page.locator("#experience ol").waitFor();
      await settle(page);
      const shown = await page.evaluate(() => Array.from(document.querySelectorAll("#experience ol > li"), (item) => item.checkVisibility()).filter(Boolean).length);
      if (shown !== 4) failures.push(`${label}: after a reload ${shown} entries are shown, not 4`);
      await context.close();
    }
  }
  assert.deepEqual(failures, []);
});

// ---------------------------------------------------------------------------------------------
// Projects and certificates: the diagram's zoom badge, the n8n stage preview, the certificate
// rows, the TOEIC card's thumbnail and its redacted report; the hero's figures on one line.
// ---------------------------------------------------------------------------------------------

test("the LLaMA diagram's zoom badge covers none of its text, from 375px to 1440px wide", async () => {
  const failures = [];
  for (const path of ["/", "/llama-marketing-system"]) {
    for (const width of [1440, 1280, 1024, 768, 390, 375]) {
      const { page, context } = await open(path, { width, height: 900 });
      const figure = await page.evaluate(() => {
        const image = document.querySelector('main img[src*="llama-system-diagram"]');
        const badge = image?.closest("button")?.querySelector('span[aria-hidden="true"]:has(> svg)');
        if (!image || !badge) return null;
        const i = image.getBoundingClientRect();
        const b = badge.getBoundingClientRect();
        return { src: image.currentSrc || image.src, width: i.width, badge: [b.left - i.left, b.top - i.top, b.width, b.height] };
      });
      assert.ok(figure, `${path} @${width}px: diagram and its zoom badge found`);
      // The diagram's own document, to measure each label in viewBox units.
      const svg = await context.newPage();
      await svg.goto(figure.src);
      const covered = await svg.evaluate(({ width: shownWidth, badge }) => {
        const viewBox = document.documentElement.viewBox.baseVal;
        const scale = viewBox.width / shownWidth;
        const [x, y, w, h] = [viewBox.x + badge[0] * scale, viewBox.y + badge[1] * scale, badge[2] * scale, badge[3] * scale];
        return Array.from(document.querySelectorAll("text"))
          .filter((text) => {
            const box = text.getBBox();
            return box.x < x + w && x < box.x + box.width && box.y < y + h && y < box.y + box.height;
          })
          .map((text) => text.textContent.trim());
      }, figure);
      if (covered.length > 0) failures.push(`${path} @${width}px: the badge covers ${covered.join(" | ")}`);
      await context.close();
    }
  }
  assert.deepEqual(failures, []);
});

test("the n8n card shows its stages on the dark card, and opens the full panorama, sharp when zoomed", async () => {
  for (const viewport of [DESKTOP, PHONE]) {
    const { page, context } = await open("/", viewport);
    const button = page.locator('#projects button[aria-label*="n8n"]');
    assert.equal(await button.count(), 1, "one zoom button over the stage preview");
    const preview = await button.evaluate((element) => {
      const card = element.parentElement;
      const [r, g, b] = getComputedStyle(card).backgroundColor.match(/\d+(\.\d+)?/g).map(Number);
      return { stages: card.querySelectorAll("ol > li").length, images: card.querySelectorAll("img").length, brightest: Math.max(r, g, b) };
    });
    assert.deepEqual({ stages: preview.stages, images: preview.images }, { stages: 4, images: 0 }, "four stages, no picture on the card");
    assert.ok(preview.brightest < 64, `the preview's background is dark (rgb max ${preview.brightest})`);

    await button.scrollIntoViewIfNeeded();
    await button.click();
    await page.locator('[role="dialog"]').first().waitFor();
    await page.locator('[role="dialog"] img').waitFor();
    for (let step = 0; step < 4; step += 1) await page.keyboard.press("+");
    // The optimizer's width for the source the browser picked, once it has loaded.
    const width = await page
      .waitForFunction(() => {
        const image = document.querySelector('[role="dialog"] img');
        const source = image && image.complete ? decodeURIComponent(image.currentSrc) : "";
        const width = Number(/[?&]w=(\d+)/.exec(source)?.[1] ?? 0);
        return /hreasy-n8n-workflow-overview/.test(source) && width >= 1920 ? width : false;
      }, null, { timeout: 10_000 })
      .then((handle) => handle.jsonValue(), () => 0);
    assert.ok(width >= 1920, `@${viewport.width}px the zoomed panorama is drawn from a source at least 1920px wide (the original is 2000px)`);
    // Back at fit the whole panorama shows in its frame, which keeps the white page off the dark dialog.
    await page.keyboard.press("0");
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const fitted = await viewerFit(page);
    assert.ok(fitted && fitted.inset > 0, `@${viewport.width}px the panorama sits in a frame`);
    assert.ok(fitted.overflow <= 1 && !fitted.scrolls, `@${viewport.width}px at fit the framed panorama reaches ${fitted.overflow.toFixed(1)}px past the stage`);
    await page.keyboard.press("Escape");
    await context.close();
  }
});

test("certificate cards: in each row the metric boxes, dates, tags and links start and end at the same height", async () => {
  const failures = [];
  const parts = ["title", "metric box", "dates", "tags", "links"];
  // Two cards to a row at every width here; at 1024px, beside the homepage's sidebar, they are narrowest:
  // titles wrap most and tags have the least room.
  for (const width of [1440, 1280, 1024, 768]) {
    const { page, context } = await open("/", { width, height: 900 });
    const rows = await page.evaluate(() => {
      const byRow = new Map();
      for (const card of Array.from(document.querySelectorAll("#certificates li h3"), (title) => title.closest("li"))) {
        const body = card.querySelector(":scope > div:last-child");
        const edges = Array.from(body.children, (part) => {
          const box = part.getBoundingClientRect();
          return { top: box.top, bottom: box.bottom };
        });
        const key = Math.round(card.getBoundingClientRect().top);
        byRow.set(key, [...(byRow.get(key) ?? []), edges]);
      }
      return [...byRow.values()];
    });
    assert.ok(rows.flat().length === 4, `@${width}px: four certificate cards`);
    assert.ok(rows.every((row) => row.length > 1), `@${width}px: the cards share rows`);
    rows.forEach((row, rowIndex) =>
      row[0].forEach((_, part) => {
        for (const edge of ["top", "bottom"]) {
          const values = row.map((card) => card[part][edge]);
          const spread = Math.max(...values) - Math.min(...values);
          if (spread > 1) failures.push(`@${width}px, row ${rowIndex + 1}, ${parts[part] ?? `part ${part + 1}`} ${edge}s: ${spread.toFixed(1)}px apart`);
        }
      }),
    );
    await context.close();
  }
  assert.deepEqual(failures, []);
});

// Everything a card on the homepage can open, and the words for it. One thing went by several (看證明, 查看;
// 看案例, 看案例研究), and a certificate's links were announced in other words than the ones they show.
const LINK_WORDS = ["查看證明", "查看證書", "官方驗證", "檢視案例", "查看細節", "查看海報", "開啟線上 Demo", "查看現場", "查看分工", "查看流程", "查看分享會"];

test("the homepage's cards say what they open in one set of words, and assistive technology is given the words shown", async () => {
  const { page, context } = await open("/", DESKTOP);
  await page.locator("#experience button", { hasText: "展開其餘" }).click();
  const links = await page.evaluate(() =>
    Array.from(document.querySelectorAll("section[id] a.btn, section[id] .link-arrow"), (cue) => {
      // A certificate's 查看證書 is no control: the button over its card is.
      const control = cue.closest("a, button") ?? cue.closest("li").querySelector("button");
      const shown = cue.textContent.trim();
      return { section: cue.closest("section[id]").id, shown, name: control.getAttribute("aria-label") ?? shown };
    }),
  );
  assert.deepEqual([...new Set(links.map(({ shown }) => shown))].sort(), [...LINK_WORDS].sort());
  assert.deepEqual(links.filter(({ shown, name }) => !name.startsWith(shown)), [], "announced in other words than the ones shown");
  await context.close();
});

// From md the honour student card spans the row and the other two share the next one.
test("Honors & awards: cards that share a row end on one line, the middle one with a static note in place of 查看證明", async () => {
  const failures = [];
  for (const width of [1440, 1280, 1024, 768]) {
    const { page, context } = await open("/", { width, height: 900 });
    const cards = await page.evaluate(() => {
      const heading = Array.from(document.querySelectorAll("h3")).find((h3) => /honors\s*&\s*awards/i.test(h3.textContent ?? ""));
      return Array.from(heading?.nextElementSibling?.children ?? [], (item) => {
        const card = item.firstElementChild;
        const last = card.lastElementChild;
        const box = last.getBoundingClientRect();
        return {
          text: last.textContent.trim(),
          row: Math.round(item.getBoundingClientRect().top),
          top: box.top,
          bottom: box.bottom,
          link: Boolean(last.closest("a, button")),
          cursor: getComputedStyle(last).cursor,
        };
      });
    });
    if (cards.length !== 3) {
      failures.push(`@${width}px: ${cards.length} cards, not 3`);
    } else {
      const rows = new Map();
      for (const card of cards) rows.set(card.row, [...(rows.get(card.row) ?? []), card]);
      if (![...rows.values()].some((row) => row.length > 1)) failures.push(`@${width}px: no two cards share a row`);
      for (const row of rows.values()) {
        for (const edge of ["top", "bottom"]) {
          const values = row.map((card) => card[edge]);
          const spread = Math.max(...values) - Math.min(...values);
          if (spread > 1) failures.push(`@${width}px: the last lines of a row's cards have ${edge}s ${spread.toFixed(1)}px apart`);
        }
      }
      const [first, middle, last] = cards;
      if (first.text !== "查看證明" || last.text !== "查看證明") failures.push(`@${width}px: the side cards end with ${first.text} and ${last.text}`);
      if (!middle.text.includes("佐證")) failures.push(`@${width}px: the middle card ends with ${middle.text}`);
      if (middle.link || middle.cursor === "pointer") failures.push(`@${width}px: the middle card's note is interactive`);
    }
    await context.close();
  }
  assert.deepEqual(failures, []);
});

test("Honors & awards: the cards that open a page answer the pointer and end in an arrow; the one that states a fact does neither", async () => {
  const failures = [];
  const { page, context } = await open("/", DESKTOP, { reducedMotion: "no-preference" });
  const cards = page.locator("#experience h3", { hasText: /honors\s*&\s*awards/i }).locator("xpath=following-sibling::ul[1]/li/*");
  const look = (card) =>
    card.evaluate((element) => {
      const { borderColor, backgroundColor, backgroundImage, transform, translate, boxShadow } = getComputedStyle(element);
      return JSON.stringify({ borderColor, backgroundColor, backgroundImage, transform, translate, boxShadow });
    });
  assert.equal(await cards.count(), 3);
  for (const card of await cards.all()) {
    const [title, link, arrow] = await card.evaluate((element) => [
      element.querySelector("p + p, h4, div + p")?.textContent.trim(),
      element.matches("a[href]"),
      element.lastElementChild.querySelector(".arrow-icon") !== null,
    ]);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(300);
    const rest = await look(card);
    await card.hover();
    await page.waitForTimeout(300);
    const answers = (await look(card)) !== rest;
    if (answers !== link) failures.push(`"${title}" ${link ? "opens a page but looks the same" : "opens nothing but changes"} under the pointer`);
    if (arrow !== link) failures.push(`"${title}" ${link ? "opens a page but has no arrow" : "opens nothing but has an arrow"}`);
  }
  await context.close();
  assert.deepEqual(failures, []);
});

/**
 * How many lines the text inside each rendered element takes (text nodes only, so an inline icon
 * is no line). Elements hidden at this width (display: none) are left out.
 */
function textLines(page, selector) {
  return page.evaluate((selector) =>
    Array.from(document.querySelectorAll(selector))
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => {
        const tops = new Set();
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const rect of range.getClientRects()) if (rect.width > 0) tops.add(Math.round(rect.top));
        }
        return { text: element.textContent.replace(/\s+/g, " ").trim(), lines: tops.size };
      }),
  selector);
}

// Each width shows two of the hero's three actions: the projects below lg, the résumé from lg (the
// sidebar has no bar to hold it), and Contact at every width.
test("the hero's AI Engineer headline and both of its actions keep to one line at every width from 320px", async () => {
  const failures = [];
  for (const width of [320, 360, 375, 390, 768, 1024, 1280, 1440]) {
    const { page, context } = await open("/", { width, height: 800 });
    const runs = await textLines(page, "h1, .hero-intro a.btn");
    if (runs.length !== 3) failures.push(`@${width}px: ${runs.length} headline and action runs, not 3`);
    for (const { text, lines } of runs) if (lines !== 1) failures.push(`@${width}px "${text}" takes ${lines} lines`);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

/** The timeline's entries as shown: visible titles, the 展開其餘… / 收合 toggle, and the rail's extent. */
function timelineState(page) {
  return page.evaluate(() => {
    const list = document.querySelector("#experience ol");
    const items = Array.from(list?.children ?? []);
    const visible = items.filter((item) => item.checkVisibility());
    const toggle = list?.id ? document.querySelector(`#experience button[aria-controls="${CSS.escape(list.id)}"]`) : null;
    const shownToggle = toggle?.checkVisibility() ? toggle : null;
    const box = shownToggle?.getBoundingClientRect();
    // Each entry draws its dot (11px) and the rail segments (1px) that join it to its neighbours.
    const marks = visible.flatMap((item) => Array.from(item.querySelectorAll(":scope > span[aria-hidden='true']"), (mark) => mark.getBoundingClientRect()));
    const dots = marks.filter((mark) => mark.width > 4);
    const rails = marks.filter((mark) => mark.width <= 2 && mark.height > 0);
    return {
      lists: document.querySelectorAll("#experience ol").length,
      total: items.length,
      titles: visible.map((item) => item.querySelector("h4")?.textContent.trim()),
      toggle: shownToggle
        ? {
            text: shownToggle.textContent.replace(/\s+/g, " ").trim(),
            expanded: shownToggle.getAttribute("aria-expanded"),
            inView: box.top >= 0 && box.bottom <= window.innerHeight,
          }
        : null,
      railPastEnds: dots.length > 0 && rails.some((rail) => rail.top < dots[0].top - 1 || rail.bottom > dots[dots.length - 1].bottom + 1),
    };
  });
}

test("Work & activities: 全部 shows the four newest entries until its button opens the rest, and a group filter shows its whole group", async () => {
  const failures = [];
  for (const [name, viewport] of Object.entries(VIEWPORTS)) {
    const { page, context, problems } = await open("/", viewport);
    const fail = (message) => failures.push(`${name}: ${message}`);
    const chip = (label) => page.locator('[role="group"][aria-label^="篩選經歷"] button', { hasText: label });
    const expect = (state, step, count, toggle) => {
      if (state.titles.length !== count) fail(`${step}: ${state.titles.length} entries shown, not ${count}`);
      if (state.railPastEnds) fail(`${step}: the rail runs past the first or last dot shown`);
      if (toggle === null ? state.toggle !== null : state.toggle?.text !== toggle) fail(`${step}: toggle ${JSON.stringify(state.toggle)}, expected ${toggle}`);
    };

    const initial = await timelineState(page);
    if (initial.lists !== 1) fail(`the timeline is ${initial.lists} lists`);
    const unfold = `展開其餘 ${initial.total - 4} 項教學與活動經歷（共 ${initial.total} 項）`;
    expect(initial, "on load", 4, unfold);
    for (const title of ["AI 工作流程研究實習生", "國科會研究計畫助理"]) if (!initial.titles.includes(title)) fail(`${title} is not shown on load`);
    if (initial.toggle?.expanded !== "false") fail(`on load aria-expanded is ${initial.toggle?.expanded}`);

    const toggle = page.locator("#experience button[aria-controls]", { hasText: /展開其餘|收合/ });
    await toggle.click();
    const opened = await timelineState(page);
    expect(opened, "expanded", initial.total, "收合");
    if (opened.toggle?.expanded !== "true") fail(`expanded, aria-expanded is ${opened.toggle?.expanded}`);

    await toggle.click();
    await settle(page);
    const closed = await timelineState(page);
    expect(closed, "collapsed again", 4, unfold);
    if (!closed.toggle?.inView) fail("collapsed again, the toggle is out of view");

    for (const label of ["工作與研究", "教學與分享"]) {
      const count = Number((await chip(label).textContent()).match(/\d+/)?.[0]);
      await chip(label).click();
      expect(await timelineState(page), label, count, null);
    }
    // While a group is chosen there is no toggle; 全部 brings it back, collapsed.
    await chip("全部").click();
    expect(await timelineState(page), "全部 again", 4, unfold);
    failures.push(...problems.map((problem) => `${name}: ${problem}`));
    await context.close();
  }
  assert.deepEqual(failures, []);
});

/** Each certificate card's sheet: brightness and saturation along the path from its image to the card, and the filter's transition. */
function certificateSheets(page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll("#certificates li h3"), (title) => {
      const card = title.closest("li");
      let brightness = 1;
      let saturation = 1;
      const durations = [];
      for (let element = card.querySelector("img"); element && element !== card; element = element.parentElement) {
        const style = getComputedStyle(element);
        if (style.filter === "none") continue;
        for (const [, kind, value, percent] of style.filter.matchAll(/(brightness|saturate)\(([\d.]+)(%?)\)/g)) {
          const amount = Number(value) / (percent ? 100 : 1);
          if (kind === "brightness") brightness *= amount;
          else saturation *= amount;
        }
        const properties = style.transitionProperty.split(",").map((property) => property.trim());
        const times = style.transitionDuration.split(",").map((time) => parseFloat(time) * (time.trim().endsWith("ms") ? 1 : 1000));
        const index = properties.findIndex((property) => property === "filter" || property === "all");
        durations.push(index === -1 ? 0 : times[index % times.length]);
      }
      return { title: title.textContent.trim(), brightness, saturation, durations };
    }),
  );
}

test("certificate sheets: dimmed at rest, in their own colours on hover and on keyboard focus, and undimmed in the viewer", async () => {
  const failures = [];
  const { page, context, problems } = await open("/", DESKTOP, { reducedMotion: "no-preference" });
  const original = (sheet) => sheet.brightness > 0.999 && sheet.saturation > 0.999;
  const rest = await certificateSheets(page);
  for (const sheet of rest) {
    if (sheet.brightness > 0.95) failures.push(`at rest "${sheet.title}" has brightness ${sheet.brightness}`);
    if (!sheet.durations.length || sheet.durations.some((time) => time < 150 || time > 200)) failures.push(`"${sheet.title}" changes its filter over ${sheet.durations}ms, not 150–200ms`);
  }

  const cards = page.locator("#certificates li:has(h3)");
  for (let index = 0; index < rest.length; index += 1) {
    await cards.nth(index).hover();
    await page.waitForTimeout(350);
    const hovered = (await certificateSheets(page))[index];
    if (!original(hovered)) failures.push(`hovered, "${hovered.title}" still has brightness ${hovered.brightness}, saturation ${hovered.saturation}`);
  }
  await page.mouse.move(0, 0);
  await page.waitForTimeout(350);
  if ((await certificateSheets(page)).some(original)) failures.push("a sheet stays undimmed once the pointer has left");

  // Keyboard: Tab off the first card's button (to its 官方驗證 link) and Shift+Tab back onto it.
  const buttons = page.locator('#certificates button[aria-label^="查看證書"]');
  await buttons.first().focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  const focusVisible = await buttons.first().evaluate((button) => document.activeElement === button && button.matches(":focus-visible"));
  if (!focusVisible) failures.push("Shift+Tab did not move keyboard focus onto the first certificate");
  await page.waitForTimeout(350);
  const focused = (await certificateSheets(page))[0];
  if (!original(focused)) failures.push(`keyboard-focused, "${focused.title}" still has brightness ${focused.brightness}`);

  await buttons.first().click();
  const viewer = await page.locator('[role="dialog"] img').first().evaluate((image) => {
    const filters = [];
    for (let element = image; element && !element.matches('[role="dialog"]'); element = element.parentElement) {
      if (getComputedStyle(element).filter !== "none") filters.push(getComputedStyle(element).filter);
    }
    return filters;
  });
  if (viewer.length) failures.push(`the viewer's image is filtered: ${viewer.join(", ")}`);
  await page.keyboard.press("Escape");
  failures.push(...problems);
  await context.close();
  assert.deepEqual(failures, []);
});

/**
 * What opens the viewer in <main>, each with its cues: the magnifiers that show, and the words with an
 * arrow (查看證書 →). For a certificate or award, also the share of its frame its sheet leaves at the sides.
 */
function imageTriggers(page) {
  return page.evaluate(async () => {
    const images = Array.from(document.querySelectorAll("main img"));
    for (const image of images) image.loading = "eager";
    await Promise.all(images.map((image) => image.decode().catch(() => {})));
    const shown = (element) => {
      for (let node = element; node; node = node.parentElement) if (Number(getComputedStyle(node).opacity) < 0.05) return false;
      return element.checkVisibility();
    };
    const magnifier = '[data-icon="zoomIn"]';
    return Array.from(document.querySelectorAll("main .group"))
      .filter((card) => card.querySelector(magnifier) && !card.querySelector(".group"))
      .map((card) => {
        const mat = card.querySelector(".paper-mat")?.getBoundingClientRect();
        const sheet = card.querySelector(".paper")?.getBoundingClientRect();
        return {
          name: card.querySelector("h3")?.textContent.trim() ?? card.querySelector("img")?.alt ?? card.getAttribute("aria-label"),
          magnifiers: Array.from(card.querySelectorAll(magnifier)).filter(shown).length,
          words: Array.from(card.querySelectorAll(".link-arrow"), (cue) => cue.textContent.trim()).filter((text) => /^(查看|放大)/.test(text)),
          sides: mat && sheet ? (mat.width - sheet.width) / mat.width : 0,
          insets: mat && sheet ? [sheet.top - mat.top, sheet.left - mat.left, mat.bottom - sheet.bottom, mat.right - sheet.right] : null,
          ratio: sheet && sheet.width / sheet.height,
        };
      });
  });
}

// A certificate card had a magnifier in its corner, a 查看 or 放大查看 and an image to click, all at once,
// and showed its white sheet in a wide black frame.
test("every image that opens in the viewer has one cue at rest, and a certificate or award fills its frame but for an even mat", async () => {
  const failures = [];
  let sheets = 0;
  for (const path of paths) {
    await Promise.all(
      [DESKTOP, { width: 768, height: 1024 }, PHONE].map(async (viewport) => {
        const { page, context } = await open(path, viewport);
        for (const { name, magnifiers, words, sides, insets, ratio } of await imageTriggers(page)) {
          const where = `${path} @${viewport.width}px "${name}"`;
          if (magnifiers + words.length !== 1) failures.push(`${where}: ${magnifiers} magnifiers and ${words.length} labels (${words})`);
          if (sides > 0.2) failures.push(`${where}: ${Math.round(sides * 100)}% of the frame is empty at the sides`);
          if (insets && (path === "/" || path === "/conference")) {
            const [top, left, bottom, right] = insets;
            if (Math.min(...insets) < 5 || Math.abs(top - bottom) > 1.5 || Math.abs(left - right) > 1.5) {
              failures.push(`${where}: uneven or missing padding (${insets})`);
            }
            if (path === "/" && Math.abs(ratio - 22 / 17) > 0.01) failures.push(`${where}: sheet ratio ${ratio}`);
          }
          if (sides > 0) sheets += 1;
        }
        await context.close();
      }),
    );
  }
  assert.deepEqual(failures, []);
  assert.ok(sheets >= 3 * 8, `only ${sheets} certificates and awards seen`);
});

test("a certificate or award card's magnifier shows and its image grows a little on hover, and shows on keyboard focus", async () => {
  const failures = [];
  await Promise.all(
    [["/", "#certificates li:has(h3)"], ["/conference", "#first-place button.group"]].map(async ([path, selector]) => {
      const { page, context } = await open(path, DESKTOP, { reducedMotion: "no-preference" });
      const cards = page.locator(selector);
      const state = (card) =>
        card.evaluate((element) => ({
          magnifier: Number(getComputedStyle(element.querySelector('[data-icon="zoomIn"]').closest("span")).opacity),
          scale: Math.max(...Array.from(element.querySelectorAll("img, .paper"), (image) => Number(getComputedStyle(image).scale.split(" ")[0]) || 1)),
        }));
      for (const card of await cards.all()) {
        await card.hover();
        await page.waitForTimeout(350);
        const { magnifier, scale } = await state(card);
        if (magnifier !== 1 || scale <= 1 || scale > 1.05) failures.push(`${path}: hovered, magnifier at ${magnifier} and image at ${scale}`);
      }
      await page.mouse.move(0, 0);
      const button = cards.first().locator("xpath=descendant-or-self::button").first();
      await button.focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await page.waitForTimeout(350);
      const { magnifier } = await state(cards.first());
      if (magnifier !== 1) failures.push(`${path}: focused with the keyboard, magnifier at ${magnifier}`);
      await context.close();
    }),
  );
  assert.deepEqual(failures, []);
});

test("the résumé button reads Resume ↗ on every page: in the bar, the homepage's sidebar, the menu drawer and the footer", async () => {
  const failures = [];
  for (const path of paths) {
    const { page, context } = await open(path, PHONE);
    await page.locator('button[aria-label="開啟導覽選單"]').click();
    await page.locator('[role="dialog"]').waitFor();
    const buttons = await page.evaluate(() =>
      Array.from(document.querySelectorAll('a[href$="Resume.pdf"]:not([download])'), (link) => ({
        text: link.textContent.replace(/\s+/g, " ").trim(),
        arrow: link.querySelector(".arrow-icon")?.dataset.icon ?? "none",
        drawer: Boolean(link.closest('[role="dialog"]')),
      })),
    );
    if (buttons.length < 3 || !buttons.some(({ drawer }) => drawer)) failures.push(`${path}: ${buttons.length} résumé buttons, expected the bar's, the drawer's and the footer's`);
    for (const { text, arrow } of buttons) if (text !== "Resume" || arrow !== "external") failures.push(`${path}: "${text}" with arrow ${arrow}`);
    await context.close();
  }
  // On the narrowest phones the arrow must not cost the homepage's bar the end of the name beside it.
  const { page, context } = await open("/", { width: 320, height: 640 });
  const cut = await page.evaluate(() =>
    Array.from(document.querySelectorAll('main > nav a[href="/"] .truncate'))
      .filter((line) => line.scrollWidth > line.clientWidth)
      .map((line) => line.textContent),
  );
  if (cut.length) failures.push(`/ @320px: cut off in the bar: ${cut.join(", ")}`);
  await context.close();
  assert.deepEqual(failures, []);
});

test("certificate tags stay on one line in every card, from 640px to 1920px", async () => {
  const failures = [];
  // Two cards to a row from 640px; they are narrowest at 640px and at 1024px, where the sidebar takes its share.
  for (const width of [640, 768, 1024, 1279, 1280, 1440, 1920]) {
    const { page, context } = await open("/", { width, height: 900 });
    const cards = await page.evaluate(() =>
      Array.from(document.querySelectorAll("#certificates li h3"), (title) => {
        const tops = new Set(Array.from(title.closest("li").querySelectorAll(".tag-chip"), (chip) => Math.round(chip.getBoundingClientRect().top)));
        return { title: title.textContent.trim(), lines: tops.size };
      }),
    );
    if (cards.length !== 4) failures.push(`@${width}px: ${cards.length} certificate cards`);
    for (const { title, lines } of cards) if (lines !== 1) failures.push(`@${width}px "${title}": tags on ${lines} lines`);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

test("More research & projects: each card below the featured one has a ruled note, and the cards of a row end within a line of each other", async () => {
  const failures = [];
  // One line of the notes' text (text-sm, leading-6).
  const LINE = 24;
  // sm: two cards to a row (640px up), with the paper's card across the row.
  for (const width of [1920, 1440, 1280, 1024, 768, 640]) {
    const { page, context } = await open("/", { width, height: 900 });
    const cards = await page.evaluate(() => {
      const heading = Array.from(document.querySelectorAll("h3")).find((h3) => /more\s+research/i.test(h3.textContent ?? ""));
      return Array.from(heading?.nextElementSibling?.children ?? [], (card) => {
        // Every card ends with its link, pushed to the card's foot: the room above it is what the card lacks.
        const link = card.querySelector(".link-arrow");
        const above = link?.previousElementSibling;
        return {
          title: card.querySelector("h4")?.textContent.trim(),
          featured: card.dataset.tone === "amber",
          notes: Array.from(card.querySelectorAll("p")).filter((p) => getComputedStyle(p).borderLeftWidth === "2px").length,
          row: Math.round(card.getBoundingClientRect().top),
          room: link && above ? link.getBoundingClientRect().top - above.getBoundingClientRect().bottom : NaN,
        };
      });
    });
    const rest = cards.filter((card) => !card.featured);
    if (rest.length !== 3) failures.push(`@${width}px: ${rest.length} cards below the featured one, not 3`);
    for (const card of rest) if (card.notes !== 1) failures.push(`@${width}px "${card.title}": ${card.notes} ruled notes, not 1`);
    const rows = new Map();
    for (const card of rest) rows.set(card.row, [...(rows.get(card.row) ?? []), card]);
    for (const row of rows.values()) {
      if (row.length < 2) continue;
      const rooms = row.map((card) => card.room);
      const spread = Math.max(...rooms) - Math.min(...rooms);
      if (!(spread <= LINE + 0.5)) failures.push(`@${width}px: ${row.map((card) => `"${card.title}" ${card.room.toFixed(1)}px`).join(", ")} of empty room above the links`);
    }
    await context.close();
  }
  assert.deepEqual(failures, []);
});

test("certificates: the TOEIC card loads only its score-panel thumbnail; the viewer shows the redacted report, never the full one", async () => {
  const { page, context, requests } = await open("/", DESKTOP);
  const requested = (pattern) => requests.filter((url) => pattern.test(decodeURIComponent(url)));
  // The unredacted report (photo, birth date, registration number, QR codes) as an image of any
  // format and hash; the -thumb and -redacted copies have a hyphen where it has a dot.
  const fullReport = /toeic-score-report\.(?:[\w-]+\.)?(?:png|jpe?g|webp|avif)\b/;
  await page.locator("#certificates").scrollIntoViewIfNeeded();
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("#certificates img")).every((image) => image.complete && image.naturalWidth > 0),
  );
  assert.ok(requested(/toeic-score-report-thumb/).length > 0, "the card shows the thumbnail");
  assert.deepEqual(requested(/toeic-score-report-redacted/), [], "the whole report is not requested before the viewer opens");
  await page.locator('main button[aria-label="查看證書：TOEIC Listening & Reading"]').click();
  await page.waitForFunction(() => document.querySelector('[role="dialog"] img')?.complete === true);
  const shown = await page.locator('[role="dialog"] img').evaluate((image) => decodeURIComponent(image.currentSrc));
  assert.match(shown, /toeic-score-report-redacted/, "the viewer shows the redacted report");
  assert.deepEqual(requested(fullReport), [], "the full report is never requested");
  assert.doesNotMatch(await page.content(), fullReport, "the page does not name the full report, so it cannot be fetched by URL");
  await context.close();
});

test("certificates: the TOEIC report in the viewer and the file its 開啟原檔 opens have the photo, birth date, registration number and QR codes covered", async () => {
  // The covered areas, in pixels of the 1654 × 2339 scan (A4 at 200 dpi); each is one block of the paper's colour.
  const covered = {
    photo: [113, 170, 406, 686],
    "date of birth": [419, 327, 600, 368],
    "registration number": [419, 461, 581, 502],
    "verification QR code": [135, 788, 310, 962],
    "Android app QR code": [1275, 815, 1400, 940],
    "iOS app QR code": [1436, 815, 1561, 940],
  };
  const { page, context } = await open("/", DESKTOP);
  await page.locator('main button[aria-label="查看證書：TOEIC Listening & Reading"]').click();
  await page.waitForFunction(() => document.querySelector('[role="dialog"] img')?.complete === true);
  const measured = await page.evaluate(async (areas) => {
    /** The image's size and, 4px in from each area's edges, the spread of luminance there: 0 is one flat colour. */
    async function spreads(blob) {
      const bitmap = await createImageBitmap(blob);
      const context2d = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
      context2d.drawImage(bitmap, 0, 0);
      const spread = ([x0, y0, x1, y1]) => {
        const { data } = context2d.getImageData(x0 + 4, y0 + 4, x1 - x0 - 8, y1 - y0 - 8);
        let min = 255;
        let max = 0;
        for (let i = 0; i < data.length; i += 4) {
          const luminance = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          min = Math.min(min, luminance);
          max = Math.max(max, luminance);
        }
        return Math.round(max - min);
      };
      return { size: `${bitmap.width}×${bitmap.height}`, spreads: Object.entries(areas).map(([name, box]) => [name, spread(box)]) };
    }
    /** What 開啟原檔 opens; a PDF is one scanned page, whose only image is a JPEG stream (SOI marker to `endstream`). */
    async function original(href) {
      const blob = await (await fetch(href)).blob();
      if (blob.type !== "application/pdf") return blob;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const text = new TextDecoder("latin1").decode(bytes);
      const start = text.indexOf("\u00ff\u00d8\u00ff"); // FF D8 FF, the JPEG start-of-image marker
      if (start < 0) throw new Error(`${href} has no JPEG page image`);
      return new Blob([bytes.subarray(start, text.indexOf("endstream", start))], { type: "image/jpeg" });
    }
    const dialog = document.querySelector('[role="dialog"]');
    // The viewer's image at full size: the file the optimizer resizes, named in its `url` parameter.
    const source = new URL(dialog.querySelector("img").currentSrc).searchParams.get("url");
    const href = dialog.querySelector('a[aria-label="在新分頁開啟原檔"]').getAttribute("href");
    return [
      [source, await spreads(await (await fetch(source)).blob())],
      [href, await spreads(await original(href))],
    ];
  }, covered);
  const failures = [];
  for (const [file, { size, spreads }] of measured) {
    if (size !== "1654×2339") failures.push(`${file}: ${size}, not the 1654×2339 scan the areas are measured on`);
    for (const [name, spread] of spreads) if (spread > 8) failures.push(`${file}: the ${name} is not covered (luminance spread ${spread})`);
  }
  assert.deepEqual(failures, []);
  await context.close();
});

test("the hero's proof figures (e.g. 30 → 2 分鐘) stay on one line at every width from 320px", async () => {
  const failures = [];
  for (const width of [320, 360, 375, 768, 1024, 1280, 1440]) {
    const { page, context } = await open("/", { width, height: 800 });
    const wrapped = await page.evaluate(() =>
      Array.from(document.querySelectorAll('aside[aria-labelledby="selected-proof"] .stat-value'))
        .map((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const lines = new Set(Array.from(range.getClientRects(), (rect) => Math.round(rect.top)));
          return { text: element.textContent.trim(), lines: lines.size };
        })
        .filter(({ lines }) => lines > 1),
    );
    for (const { text, lines } of wrapped) failures.push(`@${width}px "${text}" takes ${lines} lines`);
    await context.close();
  }
  assert.deepEqual(failures, []);
});

test("a reader skimming every page, and coming back to some, is never refused by the rate limiter", async () => {
  // One reader, one IP: every page in a few seconds each, with the prefetches and images it brings.
  const { page, context } = await open("/", PHONE, { waitUntil: "load" });
  const refused = [];
  page.on("response", (response) => response.status() === 429 && refused.push(new URL(response.url()).pathname));
  for (const path of [...paths, ...paths.slice(0, 3)]) {
    await page.goto(`${server.baseUrl}${path}`, { waitUntil: "load" });
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 120));
      }
    });
  }
  await page.waitForLoadState("networkidle");
  await context.close();
  assert.deepEqual(refused, []);
});
