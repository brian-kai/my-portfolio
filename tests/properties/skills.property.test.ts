// The skills matrix's filter (lib/skills.ts) for any matrix and any order of clicks, keys and mouse
// moves: what it says is selected, counts and marks always agree, and there is always a way out. Before,
// clearing a skill with the mouse still on its chip left its works marked.
import assert from "node:assert/strict";
import test from "node:test";
import fc from "fast-check";
import { categories, defaultSkill } from "../../app/skill-work-data";
import { cardOf, firstSkillView, markedSkill, nextSkillView, worksUsing, type SkillAction } from "../../lib/skills";

type Cards = Parameters<typeof firstSkillView>[0];

/** Any matrix that keeps the data's own rules (content.property.test.ts): each skill on one card, and used there. */
const anyMatrix: fc.Arbitrary<Cards> = fc
  .uniqueArray(fc.string({ minLength: 1, maxLength: 4 }), { minLength: 2, maxLength: 12 })
  .chain((skills) =>
    fc.record({
      owner: fc.array(fc.nat({ max: 3 }), { minLength: skills.length, maxLength: skills.length }),
      extra: fc.array(fc.subarray(skills), { minLength: 1, maxLength: 5 }),
    }).map(({ owner, extra }) =>
      [0, 1, 2, 3].flatMap((card) => {
        const own = skills.filter((_, index) => owner[index] === card);
        const works = [own, ...extra.map((some) => some.filter((skill) => own.includes(skill)))];
        return own.length ? [{ key: `card ${card}`, groups: [{ skills: own }], works: works.map((used) => ({ skills: used })) }] : [];
      }),
    ),
  );
const matrix = fc.oneof(fc.constant(categories as Cards), anyMatrix);
const skillsOf = (cards: Cards) => cards.flatMap((card) => card.groups.flatMap((group) => group.skills));

const after = (cards: Cards, start: string, actions: SkillAction[]) => {
  let view = firstSkillView(cards, start);
  for (const action of actions) view = nextSkillView(cards, view, action);
  return view;
};

const journey = matrix.chain((cards) => {
  const skill = fc.constantFrom(...skillsOf(cards));
  const action: fc.Arbitrary<SkillAction> = fc.oneof(
    { arbitrary: fc.record({ press: skill }), weight: 3 },
    { arbitrary: fc.record({ preview: fc.option(skill) }), weight: 2 },
    { arbitrary: fc.record({ toggleList: fc.constantFrom(...cards.map(({ key }) => key)) }), weight: 1 },
    { arbitrary: fc.constant("clear" as const), weight: 1 },
  );
  return fc.record({ cards: fc.constant(cards), start: skill, actions: fc.array(action, { maxLength: 30 }) });
});

test("after any actions, the marked works are the marked skill's, on its card alone, at least one of them", () => {
  fc.assert(
    fc.property(journey, ({ cards, start, actions }) => {
      const view = after(cards, start, actions);
      const marked = markedSkill(view);
      const perCard = cards.map((card) => (marked === null ? 0 : worksUsing(marked, card).length));
      if (marked === null) assert.ok(perCard.every((count) => count === 0));
      else {
        assert.deepEqual(cards.filter((_, index) => perCard[index] > 0), [cardOf(cards, marked)], `${marked} marks works of other cards, or none`);
        assert.equal(perCard.reduce((sum, count) => sum + count, 0), worksUsing(marked, ...cards).length);
      }
    }),
  );
});

test("a chip selects its skill and opens its card's list; the same chip again, or clear, leaves nothing selected or marked", () => {
  fc.assert(
    fc.property(journey, ({ cards, start, actions }) => {
      let view = firstSkillView(cards, start);
      assert.deepEqual([view.selected, view.byReader, view.open], [start, false, [cardOf(cards, start)?.key]]);
      for (const action of actions) {
        const before = view;
        view = nextSkillView(cards, before, action);
        if (action === "clear" || ("press" in action && action.press === before.selected)) {
          assert.deepEqual([view.selected, markedSkill(view), view.open], [null, null, before.open]);
          assert.equal(view.byReader, true);
        } else if ("press" in action) {
          assert.deepEqual([view.selected, markedSkill(view), view.byReader], [action.press, action.press, true]);
          assert.ok(view.open.includes(cardOf(cards, action.press)!.key));
          assert.ok(before.open.every((key) => view.open.includes(key)), "selecting a skill closed a list");
        } else if ("preview" in action) {
          // A preview changes nothing but the marks, and taking it back restores them.
          assert.deepEqual({ ...view, preview: null }, { ...before, preview: null });
          assert.equal(markedSkill(view), action.preview ?? before.selected);
        } else {
          assert.deepEqual({ ...view, open: [] }, { ...before, open: [] });
          assert.notEqual(view.open.includes(action.toggleList), before.open.includes(action.toggleList));
        }
        assert.equal(new Set(view.open).size, view.open.length);
      }
    }),
  );
});

test("from any state, two presses of a chip at most select it, and one clear undoes it: no state is a trap", () => {
  fc.assert(
    fc.property(journey, fc.nat(), ({ cards, start, actions }, pick) => {
      const view = after(cards, start, actions);
      const skills = skillsOf(cards);
      const skill = skills[pick % skills.length];
      const once = nextSkillView(cards, view, { press: skill });
      const chosen = once.selected === skill ? once : nextSkillView(cards, once, { press: skill });
      assert.equal(chosen.selected, skill);
      assert.equal(markedSkill(nextSkillView(cards, chosen, "clear")), null);
    }),
  );
});

test("the site's matrix loads with its default skill selected and marked", () => {
  const view = firstSkillView(categories, defaultSkill);
  assert.equal(markedSkill(view), "LLaMA 3");
  assert.ok(worksUsing(defaultSkill, ...categories).length > 0);
});
