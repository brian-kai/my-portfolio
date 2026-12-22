// The section navs as a state machine: whatever the reader clicks, scrolls or interrupts, at most one
// item is marked at any moment, and once the page rests exactly the item of the section being read
// looks marked. It generalizes the highlight that ran through the sections a smooth scroll passed (73ebd39).
// Run `npm run build` first; `npm run test:e2e` runs this file.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import fc from "fast-check";
import { chromium } from "playwright";
import { forEachOf, openPage, sitemapPaths, startServer } from "./harness.mjs";

let server, browser, paths;
before(async () => {
  server = await startServer(Number(process.env.E2E_SECTION_NAV_PORT ?? 3109));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  paths = await sitemapPaths(server.baseUrl);
});
after(async () => {
  await browser?.close();
  await server?.stop();
});

/** Records, on every frame from here on, how many items are marked, and keeps the frames with more than one. */
function watchMarks() {
  window.crowded = [];
  const look = () => {
    const marked = document.querySelectorAll('nav [aria-current="true"]');
    if (marked.length > 1) window.crowded.push(Array.from(marked, (item) => item.textContent).join(" + "));
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

/** Waits until neither the scroll position, nor the marked item, nor any transition in the nav moves any more. */
const rest = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        let last = "";
        let since = performance.now();
        const look = (now) => {
          const running = document.getAnimations().some((animation) => animation instanceof CSSTransition && animation.effect.target.closest("nav"));
          const state = `${scrollY} ${document.querySelector('nav [aria-current="true"]')?.textContent} ${running}`;
          if (state !== last) {
            last = state;
            since = now;
          }
          if (!running && now - since > 180) resolve();
          else requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      }),
  );

/** Each item's label, whether it is marked, and its look: the colours of its parts and the length of its rule. */
const items = (page) =>
  page.evaluate(() => {
    const nav = Array.from(document.querySelectorAll('nav [href^="#"]')).filter((item) => item.checkVisibility() && !item.closest('[role="dialog"]'));
    return nav.map((item) => {
      const parts = [item, ...item.querySelectorAll("*")].map((part) => {
        const { color, backgroundColor, boxShadow } = getComputedStyle(part);
        return [color, backgroundColor, boxShadow].join(" ");
      });
      const rule = item.querySelector(".side-nav-rule")?.getBoundingClientRect().width ?? 0;
      return { label: item.textContent, marked: item.getAttribute("aria-current") === "true", look: `${parts.join(" | ")} ${Math.round(rule)}px` };
    });
  });

test("section navs: under any mix of clicks and scrolling, never two items marked, and at rest one look per state", async () => {
  const failures = [];
  await forEachOf(paths, async (path) => {
    // With motion the scrolls are smooth: that is when two items could be marked.
    const page = await openPage(browser, `${server.baseUrl}${path}`, { width: 1440, reducedMotion: "no-preference" });
    await page.evaluate(watchMarks);
    const count = (await items(page)).length;
    assert.ok(count > 1, `${path}: ${count} section links`);
    const nav = page.locator('nav [href^="#"]:visible');
    const step = fc.oneof(
      { arbitrary: fc.record({ click: fc.nat({ max: count - 1 }) }), weight: 3 },
      { arbitrary: fc.record({ wheel: fc.integer({ min: -2500, max: 2500 }) }), weight: 2 },
      { arbitrary: fc.record({ jump: fc.double({ min: 0, max: 1, noNaN: true }) }), weight: 1 },
    );
    // Short pauses, so most steps interrupt the scroll before them.
    const steps = fc.array(fc.tuple(step, fc.integer({ min: 0, max: 350 })), { minLength: 5, maxLength: 8 });
    for (const [round, sequence] of fc.sample(steps, { numRuns: 2, seed: Number(process.env.FC_SEED ?? 41) + paths.indexOf(path) }).entries()) {
      let clicked = null;
      for (const [action, pause] of sequence) {
        if ("click" in action) await nav.nth((clicked = action.click)).click();
        else {
          clicked = null;
          await page.mouse.move(1200, 600);
          if ("wheel" in action) await page.mouse.wheel(0, action.wheel);
          else await page.evaluate((share) => scrollTo({ top: share * document.documentElement.scrollHeight, behavior: "smooth" }), action.jump);
        }
        await page.waitForTimeout(pause);
      }
      await page.mouse.move(1200, 600); // Off the nav: a hovered item looks different, and may.
      await rest(page);
      const done = `${path} round ${round + 1} (${JSON.stringify(sequence.map(([action]) => action))})`;
      const now = await items(page);
      const marked = now.filter((item) => item.marked);
      if (marked.length > 1) failures.push(`${done}: marked at rest: ${marked.map(({ label }) => label)}`);
      if (clicked !== null && !now[clicked].marked) failures.push(`${done}: "${now[clicked].label}" was clicked last, "${marked[0]?.label}" is marked`);
      // Whatever is not marked looks alike, and unlike the marked one: no trace of an earlier highlight.
      const plain = new Set(now.filter((item) => !item.marked).map(({ look }) => look));
      if (plain.size > 1) failures.push(`${done}: the unmarked items have ${plain.size} looks`);
      if (marked[0] && plain.has(marked[0].look)) failures.push(`${done}: "${marked[0].label}" is marked but looks like the others`);
    }
    for (const labels of new Set(await page.evaluate(() => window.crowded))) failures.push(`${path}: marked at once: ${labels}`);
    await page.context().close();
  });
  assert.deepEqual(failures, []);
});
