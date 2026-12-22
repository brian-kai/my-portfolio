// The skills matrix's rules, apart from how it looks (app/skill-work-matrix.tsx): which skill is
// selected, which one a mouse previews, and the works that marks. They hold for any matrix and any
// order of actions (tests/properties/skills.property.test.ts).

type Work = { skills: readonly string[] };
type Card = { key: string; groups: readonly { skills: readonly string[] }[]; works: readonly Work[] };

export type SkillView = {
  selected: string | null;
  /** Whether the reader chose it; false for the skill selected on load. */
  byReader: boolean;
  /** The skill under the mouse, marked in place of the selected one until the mouse leaves it. */
  preview: string | null;
  /**
   * The cards whose list of works is open below lg, where the cards stack and every list starts
   * closed. Selecting a skill opens its card's; none closes by itself, which would pull up everything
   * below it, including a chip just tapped in a later card.
   */
  open: readonly string[];
};

export type SkillAction =
  /** A chip pressed: selects its skill, or clears the selection if it was selected. */
  | { press: string }
  | { preview: string | null }
  | { toggleList: string }
  | "clear";

/** The card that lists a skill. */
export const cardOf = <C extends Card>(cards: readonly C[], skill: string): C | undefined =>
  cards.find((card) => card.groups.some((group) => group.skills.includes(skill)));

/** The works of a card, or of all cards, that use a skill. */
export const worksUsing = <W extends Work>(skill: string, ...cards: readonly { works: readonly W[] }[]): W[] =>
  cards.flatMap((card) => card.works.filter((work) => work.skills.includes(skill)));

/** The skill whose works are marked. */
export const markedSkill = (view: SkillView): string | null => view.preview ?? view.selected;

const opened = (cards: readonly Card[], open: readonly string[], skill: string): readonly string[] => {
  const key = cardOf(cards, skill)?.key;
  return key === undefined || open.includes(key) ? open : [...open, key];
};

/** The matrix as it loads: `skill` selected, its card's list open, nothing chosen by the reader yet. */
export const firstSkillView = (cards: readonly Card[], skill: string): SkillView => ({
  selected: skill,
  byReader: false,
  preview: null,
  open: opened(cards, [], skill),
});

export function nextSkillView(cards: readonly Card[], view: SkillView, action: SkillAction): SkillView {
  if (action === "clear" || ("press" in action && action.press === view.selected)) {
    // The preview goes too: the mouse is often still on the chip, whose works would stay marked.
    return { ...view, selected: null, byReader: true, preview: null };
  }
  if ("press" in action) {
    return { selected: action.press, byReader: true, preview: null, open: opened(cards, view.open, action.press) };
  }
  if ("preview" in action) return { ...view, preview: action.preview };
  const { toggleList: key } = action;
  return { ...view, open: view.open.includes(key) ? view.open.filter((item) => item !== key) : [...view.open, key] };
}
