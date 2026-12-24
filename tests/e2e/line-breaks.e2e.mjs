// Where Chinese text wraps, on every page from 320px to 1920px. A page is loaded once and its window
// resized, so a few seconds cover every width. The rules are in lib/word-breaks.ts
// (tests/properties/word-breaks.property.test.ts); this checks that no text on a page escapes them.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { wordBreaks } from "../../lib/word-breaks.ts";
import { laidOut, launchBrowser, nextClientIp, sitemapPaths, startServer } from "./harness.mjs";

const WIDTHS = [320, 360, 375, 414, 430, 500, 560, 640, 700, 768, 834, 900, 1024, 1100, 1180, 1280, 1366, 1440, 1536, 1680, 1920];

let server;
let browser;

before(async () => {
  server = await startServer(Number(process.env.E2E_LINE_BREAKS_PORT ?? 3106));
  browser = await launchBrowser();
});

after(async () => {
  await browser?.close();
  await server?.stop();
});

/** Runs `check(page, width)` on a page at each width, with all that its buttons unfold open, and under each of its tabs. */
async function atEveryWidth(path, check) {
  const page = await browser.newPage({
    viewport: { width: WIDTHS[0], height: 900 },
    reducedMotion: "reduce",
    extraHTTPHeaders: { "x-forwarded-for": nextClientIp() },
  });
  await page.goto(server.baseUrl + path, { waitUntil: "networkidle" });
  await laidOut(page);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const folded = page.locator('main section button[aria-expanded="false"]');
  while (await folded.count()) await folded.first().click();
  const tabs = await page.getByRole("tab").all();
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const tab of tabs.length ? tabs : [null]) {
      await tab?.click();
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await check(page, width);
    }
  }
  await page.close();
}

/**
 * Each block of Chinese text shown in <main>, with the offsets its lines after the first start at
 * (`own` if a box of its own starts there: a phrase, or a stretch kept on one line), and how far its
 * text reaches past the block. A title broken at its space on purpose is `loose`.
 */
const textBlocks = (page) =>
  page.evaluate(() => {
    const inline = (element) => /^inline(-block)?$/.test(getComputedStyle(element).display);
    const blocks = new Map();
    const walker = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!node.textContent.trim() || !parent.checkVisibility() || parent.closest(".sr-only, script, style")) continue;
      let block = parent;
      while (inline(block)) block = block.parentElement;
      blocks.set(block, [...(blocks.get(block) ?? []), node]);
    }

    const range = document.createRange();
    return Array.from(blocks, ([block, nodes]) => {
      const starts = [];
      let offset = 0;
      let line = null;
      let right = -Infinity;
      for (const node of nodes) {
        const style = getComputedStyle(node.parentElement);
        for (let index = 0; index < node.length; index += 1, offset += 1) {
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          const box = range.getClientRects()[0];
          if (!box || box.width === 0) continue;
          if (node.textContent[index].trim()) right = Math.max(right, box.right);
          const middle = box.top + box.height / 2;
          if (line !== null && middle - line > box.height * 0.6) {
            starts.push({ at: offset, own: index === 0 && (style.display === "inline-block" || style.whiteSpace === "nowrap") });
          }
          if (line === null || Math.abs(middle - line) > box.height * 0.6) line = middle;
        }
      }
      const style = getComputedStyle(block);
      const edge = block.getBoundingClientRect().right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth);
      return { text: nodes.map((node) => node.textContent).join(""), starts, past: right - edge, loose: Boolean(block.closest(".break-keep")) };
    }).filter(({ text }) => /\p{Script=Han}/u.test(text));
  });

const HAN = /\p{Script=Han}/u;

test("on every page and at every width, Chinese lines break between words, start with more than a character and its comma, end on more than three characters, and fit", async () => {
  const failures = new Set();
  let lines = 0;
  const paths = [...(await sitemapPaths(server.baseUrl)), "/no-such-page"];
  const next = async () => {
    for (let path = paths.shift(); path; path = paths.shift()) {
      await atEveryWidth(path, async (page, width) => {
        for (const { text, starts, past, loose } of await textBlocks(page)) {
          const at = (offset) => `${text.slice(Math.max(0, offset - 12), offset)}⏎${text.slice(offset, offset + 12)}`.replace(/\s+/g, " ");
          const fail = (what) => failures.add(`${path} @${width}px ${what}`);
          const allowed = new Set(wordBreaks(text));
          lines += starts.length;
          for (const start of starts) {
            if (HAN.test(text[start.at - 1]) && HAN.test(text[start.at]) && !start.own && !allowed.has(start.at)) fail(`inside a word: ${at(start.at)}`);
            if (/^\p{Script=Han}[，。、；：！？）」』]/u.test(text.slice(start.at))) fail(`one character and its punctuation: ${at(start.at)}`);
          }
          const last = starts.at(-1);
          if (last && !loose && Array.from(text.slice(last.at).replace(/\s/g, "")).length <= 3) fail(`a short last line: ${at(last.at)}`);
          if (past > 1) fail(`${past.toFixed(0)}px past its block: ${text.trim().slice(0, 40)}`);
        }
      });
    }
  };
  await Promise.all([next(), next(), next()]);
  assert.ok(lines > 2000, `only ${lines} lines checked`);
  assert.deepEqual([...failures], []);
});

test("the About lead keeps each of its phrases on one line at every width, on four lines at most and two even ones on a wide desktop", async () => {
  const failures = [];
  await atEveryWidth("/", async (page, width) => {
    const lead = await page.evaluate(() => {
      const element = document.querySelector("#about .text-phrase");
      const boxes = Array.from(element.children, (phrase) => phrase.getBoundingClientRect());
      const rows = Map.groupBy(boxes, (box) => Math.round(box.top));
      return {
        lineHeight: parseFloat(getComputedStyle(element).lineHeight),
        phrases: boxes.map((box) => box.height),
        rows: Array.from(rows.values(), (row) => Math.max(...row.map((box) => box.right)) - Math.min(...row.map((box) => box.left))),
      };
    });
    if (lead.phrases.length !== 8) failures.push(`@${width}px: ${lead.phrases.length} phrases`);
    if (lead.phrases.some((height) => height > lead.lineHeight * 1.5)) failures.push(`@${width}px: a phrase takes two lines`);
    if (lead.rows.length > 4) failures.push(`@${width}px: ${lead.rows.length} lines`);
    if (width >= 1366 && (lead.rows.length !== 2 || Math.abs(lead.rows[0] - lead.rows[1]) > lead.rows[0] * 0.15)) {
      failures.push(`@${width}px: lines of ${lead.rows.map(Math.round).join(", ")}px`);
    }
  });
  assert.deepEqual(failures, []);
});
