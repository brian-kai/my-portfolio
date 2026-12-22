// Links broke before when a page or file was renamed or removed (12e6826, b46c7a0) and when pages
// named each other differently (ad09ebe). Pages, sections, files and other sites are therefore
// written down once (app/site-links.ts, app/detail-pages.ts) and typed from the app folder, and this
// checks that nothing goes around those lists.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { detailPages, wayBack, type DetailPath } from "../../app/detail-pages";
import { files, homeSections, sites, type Href, type HomeSection } from "../../app/site-links";
import { isSafeHref } from "../../lib/security";
import { pageRoutes, sourceFiles } from "../site-surface";

const root = new URL("../../", import.meta.url);
const paths = Object.keys(detailPages) as DetailPath[];

test("a link to a page, section or file that does not exist does not type-check", () => {
  // tsc fails on a line here that no longer is an error, so these are checks of the types themselves.
  // @ts-expect-error -- no such page
  const page: Href = "/confrence";
  // @ts-expect-error -- no such page, even with a section
  const section: Href = "/confrence#awards";
  // @ts-expect-error -- no such file
  const file: Href = "/file/Huang_Kai-Chun_CV.pdf";
  // @ts-expect-error -- not a section of the homepage
  const home: HomeSection = "#certificate";
  // @ts-expect-error -- the homepage is not a detail page
  const detail: DetailPath = "/";
  assert.ok([page, section, file, home, detail].every(Boolean));
});

test("every page of the app is described once, and nothing else is", async () => {
  assert.deepEqual(["/", ...paths].sort(), await pageRoutes());
});

test("every page leads on to two others and back to its section, and can be reached from another page", () => {
  const sections = new Set<string>(homeSections.map(({ href }) => `/${href}`));
  for (const path of paths) {
    const { next } = detailPages[path];
    assert.equal(new Set<string>([path, ...next]).size, 3, `${path} suggests itself or one page twice`);
    assert.ok(paths.some((other) => (detailPages[other].next as readonly string[]).includes(path)), `no page leads on to ${path}`);
    const { label, section } = wayBack(path);
    assert.ok(sections.has(section), `${path} belongs to ${section}`);
    assert.equal(label.toLowerCase(), section.slice(2), `${path}: the way back says ${label} and goes to ${section}`);
  }
});

test("every file and every page elsewhere is a safe link, and every file is in public/file", async () => {
  assert.deepEqual([...Object.values(sites), ...Object.values(files)].filter((href) => !isSafeHref(href)), []);
  assert.deepEqual(Object.values(sites).filter((href) => !href.startsWith("https://")), []);
  const served = (await readdir(new URL("public/file", root))).map((name) => `/file/${name}`);
  assert.deepEqual(Object.values(files).filter((href) => !served.includes(href)), []);
});

test("no file, and no page of the owner elsewhere, is written out anywhere but in app/site-links.ts", async () => {
  const strays = [];
  for (const file of await sourceFiles()) {
    if (file === "app/site-links.ts") continue;
    const code = await readFile(new URL(file, root), "utf8");
    for (const [index, line] of code.split("\n").entries()) {
      if (/["'`]\/file\/[\w-]/.test(line) || Object.values(sites).some((url) => line.includes(url))) strays.push(`${file}:${index + 1}: ${line.trim()}`);
    }
  }
  assert.deepEqual(strays, []);
});
