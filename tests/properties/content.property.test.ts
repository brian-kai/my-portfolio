// Content rules that broke before (see git history): figures that disagreed between pages
// (9646ff2, 12e6826, 26edd7f), claims that contradicted the source documents (a12b194), links to
// pages or files that were removed (12e6826, b46c7a0) and the newest-first timeline (26edd7f).
// The data here is finite, so each rule is checked for every item, not for a sample.
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";
import sitemap from "../../app/sitemap";
import { categories, defaultSkill } from "../../app/skill-work-data";
import { automationMetrics, cieAward, courseHonors, education, honorSharing, workflowInternship } from "../../app/resume-highlights";
import { isSafeHref } from "../../lib/security";
import { pageRoutes } from "../site-surface";

const root = new URL("../../", import.meta.url);

/** "/file/x.pdf" is served from public/; a page path must be an App Router route; "#id" is on the homepage. */
async function assertHrefResolves(href: string, routes: string[]) {
  assert.ok(isSafeHref(href), `${href} is not an allowed link`);
  if (/^https:\/\//.test(href)) return;
  if (href.startsWith("#")) return; // Checked against the rendered homepage in tests/e2e/content.e2e.mjs.
  const path = href.replace(/[?#].*$/, "");
  if (routes.includes(path)) return;
  await access(new URL(`public${decodeURIComponent(path)}`, root)).catch(() => {
    assert.fail(`${href} is neither a page nor a file in public/`);
  });
}

test("every skill in the matrix is used by at least one work of its card, and every work's skills are on that card", () => {
  for (const category of categories) {
    const listed = category.groups.flatMap((group) => group.skills);
    const used = new Set(category.works.flatMap((work) => work.skills));
    for (const skill of listed) assert.ok(used.has(skill), `${category.key}: ${skill} highlights no work`);
    for (const work of category.works) {
      for (const skill of work.skills) assert.ok(listed.includes(skill), `${category.key}: ${work.title} uses ${skill}, which the card does not list`);
    }
  }
});

test("the skill selected on load is a listed skill and highlights at least one work of its card", () => {
  const holding = categories.filter((category) => category.groups.some((group) => group.skills.includes(defaultSkill)));
  assert.equal(holding.length, 1, `${defaultSkill} is listed on ${holding.length} cards, not exactly one`);
  const matched = holding[0].works.filter((work) => work.skills.includes(defaultSkill));
  assert.ok(matched.length > 0, `${defaultSkill} is selected on load but highlights no work`);
});

test("skills, work titles and list ids are unique, so React keys and DOM ids never collide", () => {
  const ids = categories.map((category) => `skill-works-${category.key.slice(0, 2)}`);
  assert.equal(new Set(ids).size, ids.length, `duplicate works-list ids: ${ids}`);
  const allSkills = categories.flatMap((category) => category.groups.flatMap((group) => group.skills));
  assert.equal(new Set(allSkills).size, allSkills.length, "a skill is listed twice");
  for (const category of categories) {
    const titles = category.works.map((work) => work.title);
    assert.equal(new Set(titles).size, titles.length, `${category.key}: duplicate work title`);
    const labels = category.groups.map((group) => group.label);
    assert.equal(new Set(labels).size, labels.length, `${category.key}: duplicate group label`);
  }
});

test("every work in the matrix links to a page, a public file, a homepage section or an https site", async () => {
  const routes = await pageRoutes();
  for (const work of categories.flatMap((category) => category.works)) await assertHrefResolves(work.href, routes);
  for (const href of [workflowInternship.href, honorSharing.href]) await assertHrefResolves(href, routes);
});

test("the Google Data Analytics certificate is never credited with R (a12b194)", () => {
  let matched = 0;
  for (const work of categories.flatMap((category) => category.works)) {
    if (/Google Data Analytics/i.test(work.title)) {
      matched += 1;
      assert.ok(!work.skills.includes("R"), `${work.title} lists R`);
    }
  }
  assert.ok(matched > 0, "expected Google Data Analytics work entry");
});

const numbersIn = (text: string) => Array.from(text.matchAll(/\d+(?:\.\d+)?/g), ([number]) => Number(number));

test("each automation metric repeats a figure stated in the internship description", () => {
  const stated = new Set(numbersIn(workflowInternship.description));
  for (const metric of automationMetrics) {
    for (const number of numbersIn(metric.value)) {
      assert.ok(stated.has(number), `${metric.label} shows ${metric.value}, but the description never states ${number}`);
    }
  }
});

const MONTH = /^(\d{4})\.(0[1-9]|1[0-2])$/;
const monthIndex = (value: string) => {
  const match = MONTH.exec(value);
  assert.ok(match, `${value} is not a YYYY.MM month`);
  return Number(match[1]) * 12 + Number(match[2]) - 1;
};

/** Every "YYYY.MM" and "YYYY.MM–YYYY.MM" in a text is a real month, and ranges run forwards. */
function assertDatesWellFormed(text: string) {
  for (const [, start, end] of text.matchAll(/(\d{4}\.\d{2})(?:\s*[–-]\s*(\d{4}\.\d{2}))?/g)) {
    const from = monthIndex(start);
    if (end) assert.ok(monthIndex(end) >= from, `${start}–${end} runs backwards`);
  }
}

test("every date in the shared résumé data is a real month and every range runs forwards", () => {
  for (const text of [
    workflowInternship.period,
    honorSharing.period,
    cieAward.date,
    ...courseHonors.map((honor) => honor.date),
    ...education.map((item) => item.period),
  ]) {
    assertDatesWellFormed(text);
  }
  // The internship is shown with its dates on three surfaces; they all read this one string.
  assert.match(workflowInternship.period, /^\d{4}\.\d{2}–\d{4}\.\d{2}$/);
  assert.match(honorSharing.period, /^\d{4}\.\d{2}$/);
});

test("the sitemap lists every page of the site exactly once, and nothing else", async () => {
  const listed = sitemap().map((entry) => new URL(entry.url).pathname);
  assert.equal(new Set(listed).size, listed.length, "a page is listed twice");
  assert.deepEqual([...listed].sort(), await pageRoutes());
});

test("shared project results agree with the workflow audit, bars, and award evidence", async () => {
  const { automation, accuracy, essay, generation, human, relativeGain } = await import("../../app/project-facts");
  const { llamaAwards } = await import("../../app/llama-awards");
  // Independent evidence from the 2026-09-27 panorama, not a second production constant.
  assert.equal(automation.workflows, 88 - 36);
  assert.ok(automation.after > 0 && automation.after < automation.before);
  assert.ok(automation.success > 0 && automation.success <= 100);
  assert.ok(accuracy.before > 0 && accuracy.before < accuracy.after && accuracy.after <= 100);
  for (const score of [...Object.values(essay), ...Object.values(human)]) {
    assert.ok(Number(score) >= 0 && Number(score) <= 1);
  }
  for (const result of Object.values(generation)) {
    assert.ok(result.base > 0 && result.ours > result.base);
    const gain = Number.parseFloat(relativeGain(result));
    assert.ok(Math.abs(result.base * (1 + gain / 100) - result.ours) <= result.base / 200);
  }
  assert.equal(new Set(llamaAwards.map(award => award.rank)).size, llamaAwards.length);
});
