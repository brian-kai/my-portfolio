// The skills matrix as a state machine, driven the way readers drive it (mouse, touch, keyboard) and
// compared after every step with what app/skill-work-data.ts says. It generalizes:
// - a skill whose works were not all marked, or marked nothing (the card, the count and the list must agree)
// - a selection the reader could not see or could not get out of
// Run `npm run build` first; `npm run test:e2e` runs this file.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import fc from "fast-check";
import "../setup/register.mjs";
import { launchBrowser, openPage, startServer } from "./harness.mjs";

const { categories, defaultSkill } = await import("../../app/skill-work-data.ts");
const skills = categories.flatMap(({ groups }) => groups.flatMap((group) => group.skills));

let server, browser;
before(async () => {
  server = await startServer(Number(process.env.E2E_SKILLS_PORT ?? 3108));
  browser = await launchBrowser();
});
after(async () => {
  await browser?.close();
  await server?.stop();
});

async function openMatrix(t, width) {
  const page = await openPage(browser, server.baseUrl, { width });
  t.after(() => page.context().close());
  // Assembled in the browser one frame after the page's effects (Escape among them) are in place.
  await page.locator('#contact a[href^="mailto:"]').waitFor({ state: "attached" });
  return page;
}

/** What the reader sees: the pressed chips, the sentence above the cards, each card's count, and the marked works. */
const seen = (page) =>
  page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll("#skills article"));
    const marked = (link) => parseFloat(getComputedStyle(link).borderLeftWidth) > 0;
    return {
      pressed: Array.from(document.querySelectorAll('#skills button[aria-pressed="true"]'), (chip) => chip.textContent.trim()),
      sentence: document.querySelector("#skills [aria-live]").textContent.replace(/\s+/g, " ").trim(),
      clear: getComputedStyle(document.querySelector("#skills article").parentElement.previousElementSibling.querySelector("button")).visibility === "visible",
      counts: cards.map((card) => Number(card.textContent.match(/(\d+) 件相關/)?.[1] ?? 0)),
      works: cards.map((card) => Array.from(card.querySelectorAll("ul a")).filter(marked).map((link) => link.textContent.trim())),
      open: cards.map((card) => getComputedStyle(card.querySelector("ul")).display !== "none"),
    };
  });

const worksOf = (skill) => categories.map(({ works }) => works.filter((work) => work.skills.includes(skill)).map(({ title }) => title));

/** Compares the page with the data for a selected skill (or null) and the skill marked: the one under the mouse, else the selected one. */
function assertShows(view, { selected, marked }, step) {
  assert.deepEqual(view.pressed, selected ? [selected] : [], `${step}: pressed chips`);
  assert.equal(view.clear, selected !== null, `${step}: 清除選取 is ${view.clear ? "shown" : "hidden"}`);
  const works = marked ? worksOf(marked) : categories.map(() => []);
  assert.deepEqual(view.works, works, `${step}: marked works`);
  assert.deepEqual(view.counts, works.map((titles) => titles.length), `${step}: the cards' counts`);
  if (selected) {
    const [, name, count] = view.sentence.match(/^目前篩選：(.+?)（(\d+) 件相關作品）· 點擊標籤切換$/) ?? [];
    assert.deepEqual([name, Number(count)], [selected, worksOf(selected).flat().length], `${step}: "${view.sentence}"`);
    assert.ok(view.open[categories.findIndex(({ groups }) => groups.some((group) => group.skills.includes(selected)))], `${step}: the list of works is closed`);
  } else assert.equal(view.sentence, "尚未篩選 · 點擊標籤查看相關作品", `${step}: nothing is selected, yet the sentence says "${view.sentence}"`);
}

for (const width of [375, 1440]) {
  test(`every skill marks exactly the works that use it, and the counts beside them agree, at ${width}px`, async (t) => {
    const page = await openMatrix(t, width);
    assertShows(await seen(page), { selected: defaultSkill, marked: defaultSkill }, "on load");
    for (const skill of skills.filter((name) => name !== defaultSkill)) {
      // From the keyboard, so no chip is under a mouse.
      await page.locator("#skills button[aria-pressed]").nth(skills.indexOf(skill)).press("Enter");
      assertShows(await seen(page), { selected: skill, marked: skill }, skill);
    }
  });
}

test("with a mouse, resting on a skill previews it, leaving restores the selection, and what the reader does last decides", async (t) => {
  const page = await openMatrix(t, 1440);
  const chip = (skill) => page.locator("#skills button[aria-pressed]").nth(skills.indexOf(skill));
  const skill = fc.constantFrom(...skills);
  const step = fc.oneof(
    fc.record({ do: fc.constantFrom("rest on", "click", "press Enter on"), skill }),
    fc.record({ do: fc.constantFrom("leave", "press Escape", "click clear") }),
    { arbitrary: fc.constant({ do: "click the chip again" }), weight: 2 },
  );
  await fc.assert(
    fc.asyncProperty(fc.array(step, { minLength: 6, maxLength: 12 }), async (steps) => {
      await page.mouse.move(5, 5);
      await page.keyboard.press("Escape");
      let selected = null, under = null, preview = null;
      const taken = [];
      for (const action of steps) {
        const target = action.do === "click the chip again" ? under : action.skill;
        if (action.do === "click the chip again" && !target) continue;
        taken.push(target ? `${action.do} ${target}` : action.do);
        if (action.do === "rest on") {
          await chip(target).hover();
          // Moving within a chip is no new visit: a preview starts when the mouse arrives.
          if (under !== target) preview = target;
          under = target;
        } else if (action.do === "leave") {
          await page.mouse.move(5, 5);
          under = preview = null;
        } else {
          if (action.do === "press Escape") await page.keyboard.press("Escape");
          else if (action.do === "press Enter on") {
            await chip(target).press("Enter");
            under = await page.evaluate(() => document.querySelector("#skills button[aria-pressed]:hover")?.textContent?.trim() ?? null);
          }
          else if (action.do === "click clear") {
            if (!selected) continue;
            await page.locator('#skills button[aria-label^="清除選取"]').click();
            under = null;
          } else {
            await chip(target).click();
            under = target;
          }
          selected = !target || selected === target ? null : target;
          preview = null; // Selecting or clearing answers for itself; nothing older stays marked.
        }
        assertShows(await seen(page), { selected, marked: preview ?? selected }, taken.join(" → "));
      }
    }),
    { numRuns: 12, seed: Number(process.env.FC_SEED ?? 77), endOnFailure: true },
  );
});
