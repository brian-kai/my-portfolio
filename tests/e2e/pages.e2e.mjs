import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import test from "node:test";
import { chromium } from "playwright";
import { nextClientIp, sitemapPaths, startServer } from "./harness.mjs";

test("every public page fits, hydrates and decodes its images at both target sizes", async t => {
  const server = await startServer(Number(process.env.E2E_PAGES_PORT ?? 3105));
  t.after(() => server.stop());
  // Chromium uses the process setting for animations inside SVG images.
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH, args: ["--force-prefers-reduced-motion"],
  });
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
        if (msg.type() === "error" || /hydration|did not match/i.test(msg.text())) errors.push(`${label}: ${msg.text()}`);
      });
      await page.goto(server.baseUrl + path, { waitUntil: "networkidle" });
      await page.locator("main h1").first().waitFor();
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
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
});
