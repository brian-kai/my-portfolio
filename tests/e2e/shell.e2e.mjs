// The parts every page shares (logo, tab icons, header, menu drawer, closing panel) are the same parts,
// with the same look, on every page. It generalizes the header, logo and favicon that drifted apart
// between the homepage and the detail pages (74a713f, 1e75448, 73ebd39).
// Run `npm run build` first; `npm run test:e2e` runs this file.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fetchText, forEachOf, launchBrowser, nextClientIp, openPage, sitemapPaths, startServer } from "./harness.mjs";

const NOT_FOUND = "/no-such-page";
let server, browser, paths;
before(async () => {
  server = await startServer(Number(process.env.E2E_SHELL_PORT ?? 3111));
  browser = await launchBrowser();
  paths = [...(await sitemapPaths(server.baseUrl)), NOT_FOUND];
});
after(async () => {
  await browser?.close();
  await server?.stop();
});

/** In the page: a visible element's look, as text: its size, type, colours, edges and spacing; for an image, its size and edges. */
const lookSource = `(element) => {
  const { width, height } = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const read = ["borderRadius", "boxShadow", "padding"];
  if (!element.matches("img")) read.push("fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "textTransform", "color", "backgroundColor", "backgroundImage", "border", "gap");
  return [Math.round(width * 10) / 10 + "x" + Math.round(height * 10) / 10, ...read.map((name) => style[name])].join(" ; ");
}`;

/** Groups \`[page, look]\` pairs by look; more than one group is drift, reported with the pages on each side. */
function drift(what, pairs) {
  const groups = Map.groupBy(pairs, ([, look]) => look);
  if (groups.size <= 1) return [];
  return [`${what} has ${groups.size} looks:\n${Array.from(groups, ([look, pages]) => `  ${pages.map(([page]) => page).join(", ")}: ${look}`).join("\n")}`];
}

test("one logo: the same mark, name and role with the same look on every page and in every place", async () => {
  const failures = [];
  for (const width of [375, 1440]) {
    const looks = [];
    await forEachOf(paths, async (path) => {
      const page = await openPage(browser, `${server.baseUrl}${path}`, { width });
      const logos = await page.locator('a[href="/"]:has(img)').filter({ visible: true }).evaluateAll((links, source) => {
        const look = eval(source);
        return links.map((link) => {
          const mark = link.querySelector("img");
          const lines = Array.from(link.querySelectorAll(".truncate"));
          return {
            source: mark.getAttribute("src"),
            drawn: mark.complete && mark.naturalWidth > 0,
            words: lines.map((line) => line.textContent).join(" / "),
            cut: lines.some((line) => line.scrollWidth > line.clientWidth),
            // The lines' boxes are as wide as the space beside the logo; their type is what must agree.
            look: [`gap ${getComputedStyle(link).gap}`, look(mark), ...lines.map((line) => look(line).replace(/^\S+/, ""))].join(" | "),
          };
        });
      }, lookSource);
      if (logos.length === 0) failures.push(`${path} @${width}: no logo`);
      for (const logo of logos) {
        if (logo.source !== "/icon.svg" || !logo.drawn) failures.push(`${path} @${width}: the mark is ${logo.source}${logo.drawn ? "" : ", not drawn"}`);
        if (logo.words !== "Kevin Huang / AI Engineer" || logo.cut) failures.push(`${path} @${width}: "${logo.words}"${logo.cut ? ", cut off" : ""}`);
        looks.push([path, logo.look]);
      }
      await page.context().close();
    });
    failures.push(...drift(`the logo @${width}`, looks));
  }
  assert.deepEqual(failures, []);
});

test("one set of icons: every page names the same ones, they load, and the tab shows the logo's mark", async () => {
  const sets = [];
  for (const path of paths) {
    const { text: html } = await fetchText(server.baseUrl, path);
    const links = Array.from(html.matchAll(/<link\b[^>]*\brel="([^"]*icon[^"]*)"[^>]*>/g), ([tag, rel]) => `${rel} ${tag.match(/\bhref="([^"]+)"/)[1]}`);
    sets.push([path, Array.from(new Set(links)).sort().join(" ")]);
  }
  assert.deepEqual(drift("the icon set", sets), []);
  const hrefs = Array.from(sets[0][1].matchAll(/ (\/\S+)/g), ([, href]) => href);
  assert.ok(["favicon.ico", "icon.svg", "apple-icon.png"].every((name) => hrefs.some((href) => href.includes(name))), `icons: ${hrefs}`);

  const file = async (href) => {
    const response = await fetch(`${server.baseUrl}${href}`, { headers: { "x-forwarded-for": nextClientIp() } });
    assert.equal(response.status, 200, `${href} answered ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  };
  for (const href of hrefs) {
    const bytes = await file(href);
    // Sizes from the files themselves: an .ico lists its images, a PNG has its size at byte 16.
    if (href.includes(".ico")) {
      const sizes = Array.from({ length: bytes.readUInt16LE(4) }, (_, index) => bytes[6 + 16 * index] || 256);
      assert.ok([16, 32].every((size) => sizes.includes(size)), `${href} has ${sizes}px images`);
    } else if (href.includes(".png")) assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [180, 180], href);
    else assert.deepEqual(bytes, await file("/icon.svg"), `${href} is not the logo's mark`);
  }
});

test("one shell: header, drawer and closing panel have the same parts, looking the same, on every detail page of a theme", async () => {
  const failures = [];
  for (const width of [375, 1440]) {
    const looks = new Map(); // "amber: Resume" -> [page, look][]
    await forEachOf(paths.filter((path) => path !== "/" && path !== NOT_FOUND), async (path) => {
      const page = await openPage(browser, `${server.baseUrl}${path}`, { width });
      if (width < 1024) {
        await page.locator('[aria-label="開啟導覽選單"]').click();
        await page.getByRole("dialog").waitFor();
        await page.mouse.move(0, 0); // Off the button: hovered, it looks different.
      }
      const parts = await page.evaluate((source) => {
        const look = eval(source);
        const theme = document.querySelector("main").matches(".theme-amber") ? "amber" : "emerald";
        const bar = document.querySelector("main > nav");
        const drawer = document.querySelector('[role="dialog"]');
        const panel = document.querySelector('[aria-labelledby="keep-exploring"]');
        const found = [["bar", look(bar)]];
        for (const [place, root] of [["bar", bar], ["drawer", drawer], ["panel", panel]]) {
          for (const control of root?.querySelectorAll("a, button") ?? []) {
            if (!control.checkVisibility() || (place === "bar" && drawer?.contains(control))) continue;
            const name = control.getAttribute("aria-label") ?? control.innerText.replace(/\s+/g, " ").trim();
            const href = control.getAttribute("href") ?? "";
            // Links that lead elsewhere on each page are one kind: a section, the way back, the pages to read next.
            const kind = control.matches(".nav-link, [role=dialog] nav a") ? "section link" : name.startsWith("←") ? "back" : control.matches("li > a") ? "next page" : name;
            // Their widths follow their words, and the next pages' heights the longer of the two.
            const own = ["section link", "back"].includes(kind) ? look(control).replace(/^[\d.]+x/, "x") : kind === "next page" ? look(control).replace(/^\S+/, "") : look(control);
            if (control.getAttribute("aria-current")) continue; // Marked differently, by design.
            found.push([`${place}: ${kind}`, `${own} ${href.startsWith("/file/") ? href : ""}`]);
          }
        }
        return found.map(([part, itsLook]) => [`${theme} ${part}`, itsLook]);
      }, lookSource);
      const names = new Set(parts.map(([part]) => part.replace(/^\w+ /, "")));
      const expected = width < 1024 ? ["drawer: section link", "drawer: back", "drawer: Resume"] : ["bar: section link", "bar: back", "bar: Resume"];
      for (const part of [...expected, "panel: next page", "panel: 聯絡我", "panel: Resume", "panel: 回首頁"]) if (!names.has(part)) failures.push(`${path} @${width}: no ${part} (${[...names]})`);
      for (const [part, look] of parts) looks.set(part, [...(looks.get(part) ?? []), [path, look]]);
      await page.context().close();
    });
    for (const [part, pairs] of looks) failures.push(...drift(`${part} @${width}`, pairs));
  }
  assert.deepEqual(failures, []);
});
