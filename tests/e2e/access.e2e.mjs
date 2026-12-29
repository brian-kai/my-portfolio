// Every page can be used without a mouse and without seeing its icons, in every state it can be in: at
// rest, with the menu drawer, an image viewer or a notice open. It generalizes the unnamed controls,
// the lost focus and the content hidden behind the fixed bar (1078a33, bec19f1, ad09ebe).
// Run `npm run build` first; `npm run test:e2e` runs this file.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { DRAWER_TRIGGER, VIEWER_TRIGGER, forEachOf, launchBrowser, openPage, sitemapPaths, startServer } from "./harness.mjs";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

let server, browser, cases;
before(async () => {
  server = await startServer(Number(process.env.E2E_ACCESS_PORT ?? 3112));
  browser = await launchBrowser();
  cases = (await sitemapPaths(server.baseUrl)).flatMap((path) => [375, 1440].map((width) => ({ path, width })));
});
after(async () => {
  await browser?.close();
  await server?.stop();
});

test("a control that shows only an icon has an aria-label, at rest and with the drawer, a viewer or a notice open; axe finds nothing in them", async () => {
  const failures = [];
  let named = 0;
  await forEachOf(cases, async ({ path, width }) => {
    const page = await openPage(browser, `${server.baseUrl}${path}`, { width });
    const check = async (state) => {
      const icons = await page.evaluate(() => {
        // The words a sighted reader gets: text drawn, not text for screen readers only.
        const words = (element) =>
          Array.from(element.childNodes, (node) => {
            if (node.nodeType === Node.TEXT_NODE) return node.data;
            return node instanceof HTMLElement && !node.matches(".sr-only") && node.checkVisibility() ? words(node) : "";
          }).join("").trim();
        return Array.from(document.querySelectorAll("a[href], button, summary, input, select, textarea, [role='button'], [role='tab']"))
          .filter((control) => control.checkVisibility({ opacityProperty: false }) && !words(control))
          .map((control) => ({ label: control.getAttribute("aria-label")?.trim() ?? "", html: control.outerHTML.slice(0, 140) }));
      });
      named += icons.length;
      for (const { label, html } of icons) if (!label) failures.push(`${path} @${width}, ${state}: ${html}`);
    };
    await page.evaluate(axeSource);
    const axe = async (state, selector) => {
      const violations = await page.evaluate(async (scope) => {
        const result = await window.axe.run(scope ?? document, {
          runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        });
        return result.violations.map(({ id, nodes }) => `${id} ×${nodes.length}: ${nodes[0].html.slice(0, 120)}`);
      }, selector);
      for (const violation of violations) failures.push(`${path} @${width}, ${state}: axe ${violation}`);
    };
    await check("at rest");
    await page.evaluate(() => Promise.allSettled(document.getAnimations().map(animation => animation.finished)));
    await axe("at rest");
    const drawer = page.locator(DRAWER_TRIGGER).filter({ visible: true });
    const viewer = page.locator(VIEWER_TRIGGER).filter({ visible: true });
    for (const [state, trigger] of [["drawer", drawer], ["viewer", viewer.first()]]) {
      if (!(await trigger.count())) continue;
      await trigger.click();
      await page.getByRole("dialog").waitFor();
      if (state === "viewer") await page.locator('[role="dialog"] img').waitFor();
      await check(state);
      await axe(state, '[role="dialog"]');
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "detached" });
    }
    for (const copy of await page.locator('#contact button[data-copy-email], [aria-label="複製 Email 地址"]').filter({ visible: true }).all()) {
      await copy.click();
      const dismiss = page.getByRole("button", { name: "關閉通知" });
      await dismiss.waitFor();
      await check("notice");
      await axe("notice", "[data-toast-region]");
      await dismiss.click();
      await dismiss.waitFor({ state: "detached" });
    }
    await page.context().close();
  });
  assert.ok(named > 100, `${named} icon-only controls checked`);
  assert.deepEqual(failures, []);
});

test("the whole page is within reach of Tab, down and back up: each control in turn, in sight, clear of the fixed bar, and the same ring whole around it", async () => {
  const failures = [];
  await forEachOf(cases, async ({ path, width }) => {
    const page = await openPage(browser, `${server.baseUrl}${path}`, { width });
    // The email row is a button until the address is put together, a frame after the rest of the page is there.
    await page.locator('[aria-label="顯示 Email 地址"]').waitFor({ state: "detached" });
    const total = await page.evaluate(() => {
      const controls = Array.from(document.querySelectorAll("a[href], button:not([disabled]), summary, input, [tabindex='0']")).filter(
        (element) => element.tabIndex >= 0 && element.checkVisibility({ visibilityProperty: true }) && !element.closest("[inert]"),
      );
      window.walk = { controls };
      return controls.length;
    });
    for (const key of ["Tab", "Shift+Tab"]) {
      const at = `${path} @${width}, ${key}`;
      const reached = new Set();
      for (let step = 0; step <= total + 1; step += 1) {
        await page.keyboard.press(key);
        const stop = await page.evaluate(() => {
          const element = document.activeElement;
          if (!element || element === document.body) return null;
          // In sight and on top at one point at least: the middle of what shows of it, or near a corner.
          const box = element.getBoundingClientRect();
          const [left, right] = [Math.max(box.left, 0), Math.min(box.right, innerWidth)];
          const [top, bottom] = [Math.max(box.top, 0), Math.min(box.bottom, innerHeight)];
          const onTop = [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]].some(([x, y]) => {
            const hit = document.elementFromPoint(left + (right - left) * x, top + (bottom - top) * y);
            return hit && (element.contains(hit) || hit.contains(element));
          });
          const style = getComputedStyle(element);
          // How far out the ring's outer edge is, and the sides on which a box around the control cuts that off.
          const reach = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
          const cut = new Set();
          let { position } = style;
          for (let around = element.parentElement; around !== document.body && position !== "fixed"; around = around.parentElement) {
            const { position: held, overflow, contain } = getComputedStyle(around);
            if (position === "absolute" && held === "static") continue;
            position = held;
            if (overflow === "visible" && contain === "none") continue;
            const edge = around.getBoundingClientRect();
            if (box.left - reach < edge.left + around.clientLeft - 0.5) cut.add("left");
            if (box.top - reach < edge.top + around.clientTop - 0.5) cut.add("top");
            if (box.right + reach > edge.left + around.clientLeft + around.clientWidth + 0.5) cut.add("right");
            if (box.bottom + reach > edge.top + around.clientTop + around.clientHeight + 0.5) cut.add("bottom");
          }
          return {
            index: window.walk.controls.indexOf(element),
            name: (element.getAttribute("aria-label") ?? element.textContent).trim().slice(0, 40),
            shown: right > left && bottom > top && onTop,
            ring: `${style.outlineStyle} ${style.outlineWidth}`,
            cut: [...cut].join(", "),
          };
        });
        // Out of the page, or round again from its other end. A trap comes round early, and leaves controls unreached.
        if (!stop || reached.has(stop.index)) break;
        reached.add(stop.index);
        if (!stop.shown) failures.push(`${at}: "${stop.name}" has focus out of sight`);
        if (stop.ring !== "solid 2px") failures.push(`${at}: "${stop.name}" has another focus ring: ${stop.ring}`);
        else if (stop.cut) failures.push(`${at}: the focus ring of "${stop.name}" is cut off: ${stop.cut}`);
      }
      const missed = await page.evaluate((stops) => window.walk.controls.filter((_, index) => !stops.includes(index)).map((element) => element.outerHTML.slice(0, 100)), [...reached]);
      // The back-to-top button comes and goes as the walk scrolls the page.
      for (const html of missed.filter((html) => !html.includes("回到頁面頂端"))) failures.push(`${at}: never reached ${html}`);
    }
    await page.context().close();
  });
  assert.deepEqual(failures, []);
});
