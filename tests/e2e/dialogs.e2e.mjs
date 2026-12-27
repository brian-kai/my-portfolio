// The site's modal dialogs (every image viewer and the menu drawer) as one state machine: opened and
// closed every way there is, in generated orders, each leaves the page as it found it. It generalizes
// the focus, Escape and scroll-lock bugs fixed one dialog at a time (1078a33, bec19f1).
// Run `npm run build` first; `npm run test:e2e` runs this file.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import fc from "fast-check";
import { forEachOf, launchBrowser, openPage, sitemapPaths, startServer } from "./harness.mjs";

let server, browser, paths;
before(async () => {
  server = await startServer(Number(process.env.E2E_DIALOGS_PORT ?? 3110));
  browser = await launchBrowser();
  paths = await sitemapPaths(server.baseUrl);
});
after(async () => {
  await browser?.close();
  await server?.stop();
});

const DRAWER = '[aria-label="開啟導覽選單"]';
const VIEWER = 'main button[aria-label^="放大檢視"], main button[aria-label^="查看證書"], main button.surface-card-interactive';

/** The Escape that ends an input method's composition. It belongs to the input method; returns whether the page left it alone. */
const composingEscape = (page) =>
  page.evaluate(() =>
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", isComposing: true, bubbles: true, cancelable: true })),
  );

// Scroll anchoring and keyboard focus can finish on the next frame.
const nextPaint = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

const state = (page) =>
  page.evaluate(() => ({
    dialogs: document.querySelectorAll('[role="dialog"], [aria-modal="true"]').length,
    locked: getComputedStyle(document.body).overflowY === "hidden",
    style: document.body.style.overflow,
    focusInside: Boolean(document.activeElement?.closest('[role="dialog"]')),
    scrollY: Math.round(scrollY),
  }));

test("viewers and drawer: however opened and closed, one at a time, and closing gives back focus, scrolling and place", async () => {
  const failures = [];
  const cases = paths.flatMap((path) => [375, 1440].map((width) => ({ path, width })));
  await forEachOf(cases, async ({ path, width }) => {
    const page = await openPage(browser, `${server.baseUrl}${path}`, { width });
    const triggers = page.locator(`${width < 1024 ? `${DRAWER}, ` : ""}${VIEWER}`).filter({ visible: true });
    const count = await triggers.count();
    if (count === 0) return page.context().close();
    // An image above the trigger can change the scroll anchor by a pixel as it decodes,
    // even with no dialog open. Settle the background first. The viewer still loads on demand.
    await page.evaluate(async () => {
      const images = Array.from(document.querySelectorAll("main img"));
      for (const image of images) image.loading = "eager";
      await Promise.all(images.map(image => image.decode()));
    });
    const visit = fc.record({
      trigger: fc.nat({ max: count - 1 }),
      open: fc.constantFrom("click", "Enter", "Space"),
      compose: fc.boolean(),
      wait: fc.boolean(), // Or close it at once, while the viewer's code or image is still loading.
      close: fc.constantFrom("Escape", "button", "backdrop"),
    });
    const [visits] = fc.sample(fc.array(visit, { minLength: 5, maxLength: 7 }), { numRuns: 1, seed: Number(process.env.FC_SEED ?? 7) + cases.findIndex((item) => item.path === path && item.width === width) });
    for (const { trigger, open, compose, wait, close } of visits) {
      const button = triggers.nth(trigger);
      const step = `${path} @${width}: ${(await button.getAttribute("aria-label")) ?? (await button.locator("h3").innerText())}, ${open}, ${wait ? "" : "at once "}${close}`;
      await button.scrollIntoViewIfNeeded();
      // Measure from where the reader activates the control, after keyboard focus has moved.
      if (open !== "click") await button.focus();
      await nextPaint(page);
      const before = await state(page);
      if (open === "click") await button.click();
      else await page.keyboard.press(open);
      const dialog = page.getByRole("dialog");
      await dialog.waitFor();
      if (wait) await page.waitForFunction(() => document.activeElement?.closest('[role="dialog"]') && !document.querySelector('[role="dialog"] [role="status"]'));
      const during = await state(page);
      if (during.dialogs !== 1) failures.push(`${step}: ${during.dialogs} dialogs open`);
      if (!during.locked) failures.push(`${step}: the page behind still scrolls`);
      if (wait && !during.focusInside) failures.push(`${step}: focus is not in the dialog`);
      if (compose) {
        const left = await composingEscape(page);
        await page.waitForTimeout(50);
        if (!left || (await dialog.count()) !== 1) {
          failures.push(`${step}: an Escape meant for the input method closed it`);
          continue;
        }
      }
      if (close === "Escape") await page.keyboard.press("Escape");
      else if (close === "button") await dialog.getByRole("button", { name: /^(關閉|關閉導覽選單|載入圖片中…)$/ }).click();
      else await page.mouse.click(width - 3, 420); // The overlay's edge: both dialogs keep clear of it.
      await dialog.waitFor({ state: "detached" });
      await nextPaint(page);
      const after = await state(page);
      if (after.dialogs) failures.push(`${step}: a dialog is still open`);
      if (after.locked || after.style !== before.style) failures.push(`${step}: the page's scroll lock is left on ("${after.style}")`);
      if (after.scrollY !== before.scrollY) failures.push(`${step}: the page moved from ${before.scrollY} to ${after.scrollY}`);
      if (!(await button.evaluate((element) => element === document.activeElement))) failures.push(`${step}: focus did not go back to its button`);
    }
    await page.context().close();
  });
  assert.deepEqual(failures, []);
});

test("an open viewer or drawer lies over every other control of the page, the back-to-top button too", async () => {
  const failures = [];
  let opened = 0;
  await forEachOf(paths.flatMap((path) => [375, 1440].map((width) => ({ path, width }))), async ({ path, width }) => {
    const page = await openPage(browser, `${server.baseUrl}${path}`, { width });
    for (const kind of [DRAWER, VIEWER]) {
      const trigger = page.locator(kind).filter({ visible: true }).last();
      if (!(await trigger.count())) continue;
      // The button shows at the end of the page, and stays for as long as the reader goes back up from there.
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.locator('[aria-label="回到頁面頂端"][aria-hidden="false"]').waitFor();
      await trigger.click();
      await page.getByRole("dialog").waitFor();
      opened += 1;
      const within = await page.evaluate(() =>
        Array.from(document.querySelectorAll("a[href], button"))
          .filter((control) => {
            // The drawer's backdrop is a button beside it.
            if (control.closest('[role="dialog"]') || control.matches('[aria-label="關閉導覽選單"]')) return false;
            const { x, y, width, height } = control.getBoundingClientRect();
            return control.contains(document.elementFromPoint(x + width / 2, y + height / 2));
          })
          .map((control) => control.getAttribute("aria-label") ?? control.textContent),
      );
      for (const name of within) failures.push(`${path} @${width}: "${name}" can be clicked with the ${kind === DRAWER ? "drawer" : "viewer"} open`);
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "detached" });
    }
    await page.context().close();
  });
  assert.ok(opened > 15, `${opened} dialogs opened`);
  assert.deepEqual(failures, []);
});

test("every viewer shows the whole image at fit, and enlarges it by what the zoom says, step by step to its limit and back", async () => {
  const failures = [];
  let steps = 0;
  const cases = paths.flatMap((path) => [375, 1440].map((width) => ({ path, width })));
  await forEachOf(cases, async ({ path, width }) => {
    const page = await openPage(browser, `${server.baseUrl}${path}`, { width });
    for (const trigger of await page.locator(VIEWER).filter({ visible: true }).all()) {
      await trigger.click();
      // Measured (an SVG has no `sizes` to tell by) and loaded.
      await page.waitForFunction(() => document.querySelector('[role="dialog"] img')?.style.width.endsWith("px") && !document.querySelector('[role="dialog"] [role="status"]'));
      const read = () =>
        page.evaluate(() => {
          const image = document.querySelector('[role="dialog"] img');
          const { paddingLeft, borderLeftWidth } = getComputedStyle(image);
          return {
            width: image.getBoundingClientRect().width - 2 * (parseFloat(paddingLeft) + parseFloat(borderLeftWidth)),
            says: Number(document.querySelector('[role="dialog"] [aria-label^="目前縮放"]').textContent.replace("%", "")) / 100,
            title: document.querySelector('[role="dialog"] h2').textContent,
            // How far it can be scrolled, and so how much of the image is out of sight.
            hidden: [image.parentElement.scrollWidth - image.parentElement.clientWidth, image.parentElement.scrollHeight - image.parentElement.clientHeight],
          };
        });
      await page.keyboard.press("0");
      const fit = await read();
      if (Math.max(...fit.hidden) > 1) failures.push(`${path} @${width}, ${fit.title}: at fit ${fit.hidden.join(" × ")}px of it are out of sight`);
      for (const key of ["=", "=", "=", "=", "=", "-", "-"]) {
        await page.keyboard.press(key);
        const { width: shown, says, title } = await read();
        steps += 1;
        if (Math.abs(shown / fit.width - says) > 0.02) failures.push(`${path} @${width}, ${title}: says ${says}×, shows ${(shown / fit.width).toFixed(2)}×`);
      }
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "detached" });
    }
    await page.context().close();
  });
  assert.ok(steps > 200, `${steps} steps checked`);
  assert.deepEqual(failures, []);
});

test("an Escape that belongs to an input method clears no selected skill", async () => {
  const page = await openPage(browser, server.baseUrl, { width: 1440 });
  await page.locator('#contact a[href^="mailto:"]').waitFor({ state: "attached" });
  const pressed = () => page.locator('#skills button[aria-pressed="true"]').allInnerTexts();
  const before = await pressed();
  assert.equal(before.length, 1);
  assert.ok(await composingEscape(page), "the page took the key");
  await page.waitForTimeout(50);
  assert.deepEqual(await pressed(), before);
  await page.context().close();
});
