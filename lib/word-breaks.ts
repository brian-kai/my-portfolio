// Where a line of Chinese may break. A browser breaks it between any two characters, so a word ends
// up on two lines, or a line opens with the last character of a word and its comma. The rules here
// keep words whole. They are pure, so tests/properties/word-breaks.property.test.ts covers them.
//
// The words come from ICU's dictionary, and a browser's may differ from Node's, which would fail
// hydration. So pages go through app/components/words.tsx, which only the server can import, and a
// client component is given the result as a prop. The loading skeletons (app/skeletons) are the one
// exception: React replaces a pending fallback rather than hydrating it.

const HAN = /\p{Script=Han}/u;
// Marks that may not start a line (full-width and ASCII closing punctuation, the bar between a label
// and its text, a hyphen) and marks that may not end one.
const CLOSING = /[\u3001\u3002\uff0c\uff0e\uff1a\uff1b\uff1f\uff01\uff09\u300d\u300f\u300b\u3009\u3011\u2026\uff5c,.;:!?)\]%-]/;
const OPENING = /[\uff08\u300c\u300e\u300a\u3008\u3010(\[]/;

/** So many characters stay together before a comma or stop, and at the start of a phrase. */
const PHRASE_TAIL = 3;
const PHRASE_HEAD = 2;

// One-character words. Those that govern what follows (與、以、把…) start a line rather than end one; those
// that belong to what precedes (的、時、後…) never start one. Any other single character is a piece of a
// word the dictionary does not know, and stays with its neighbours.
const LEADS = "與和或及以把從在到用讓更能則再為由對向給最不也會都並才被將而就是有我一各每於且可約往";
const FOLLOWS = new Set("的了過時後中內上下前間等者性");

// The site's own terms, where the dictionary cuts a word in two or misses one next to another.
const TERMS = [
  "生成", "下一輪", "準確率", "輪播圖", "涵蓋", "關聯式", "綱要設計", "正規化", "個人化", "分群", "工作流程", "待辦", "待辦事項",
  "知識蒸餾", "意圖辨識", "行銷文案", "文化季", "攤販長", "副召", "抽直屬", "上機考", "研討會", "年會", "獎項", "碩士生",
  "指導教授", "組員分工", "榮譽學生", "經驗分享會", "拆成", "莓好滋味", "工業工程", "管理學系", "工工系", "大專校院",
  "中國工業工程學會", "中國工程師學會", "台灣作業研究學會", "前處理", "整理好的", "深度學習",
  "數據分析", "數據回饋", "成效回饋", "發布平台", "研究合作", "拆好",
];

let segmenter: Intl.Segmenter | undefined;

/** Positions strictly inside one of `terms` (`inside`) and at either end of one (`edges`). */
function termPositions(text: string): { inside: Set<number>; edges: Set<number> } {
  const inside = new Set<number>();
  const edges = new Set<number>();
  for (const term of TERMS) {
    for (let start = text.indexOf(term); start >= 0; start = text.indexOf(term, start + term.length)) {
      edges.add(start).add(start + term.length);
      for (let at = start + 1; at < start + term.length; at++) inside.add(at);
    }
  }
  return { inside, edges };
}

/** Positions in `text` where a line may break besides those at its spaces and after its punctuation. */
export function wordBreaks(text: string): number[] {
  if (!HAN.test(text)) return [];
  segmenter ??= new Intl.Segmenter("zh-Hant", { granularity: "word" });
  const { inside, edges } = termPositions(text);
  const cuts = new Set<number>(edges);
  for (const { index } of segmenter.segment(text)) cuts.add(index);
  const words = Array.from(cuts).filter((at) => !inside.has(at) && at < text.length).sort((a, b) => a - b);

  return words.filter((at, index) => {
    if (index === 0) return false;
    const word = text.slice(at, words[index + 1] ?? text.length);
    const previous = text.slice(words[index - 1], at);
    const before = text[at - 1];
    if (/\s/.test(before) || /\s/.test(text[at])) return false; // a space breaks by itself
    if (CLOSING.test(text[at]) || OPENING.test(before)) return false;
    // Not within the last characters of a phrase, and not after a single one that opens it.
    let end = at;
    while (end < text.length && !CLOSING.test(text[end])) end += 1;
    if (end - at < PHRASE_TAIL) return false;
    if (CLOSING.test(before)) return before === "\uff5c"; // punctuation breaks by itself, the bar excepted
    if (!HAN.test(before) && !HAN.test(text[at])) return false; // inside a Latin name or a figure
    if (FOLLOWS.has(text[at]) && !edges.has(at)) return false;
    if (previous.length === 1 && HAN.test(previous) && !FOLLOWS.has(previous)) return false;
    if (word.length === 1 && HAN.test(word) && !LEADS.includes(word)) return false;

    let start = at;
    while (start > 0 && !CLOSING.test(text[start - 1]) && !OPENING.test(text[start - 1]) && !/\s/.test(text[start - 1])) start -= 1;
    return at - start >= PHRASE_HEAD;
  });
}

// Names and figures whose own spaces and hyphens may not break either.
const NAMES = [
  /[A-Za-z][\w.+-]*(?: \d[\w.%+\u2013-]*)+(?: \/ \d[\d.]*)?/g, // LLaMA 3 8B, Gemma 4-E4B, METEOR 23.62, GPA 3.9 / 4.3
  /[A-Za-z0-9.]+(?:[-\u2013][A-Za-z0-9.]+)+/g, // GPT-OSS-20B, 2025–2026
  /[A-Z][\w.+-]*(?: (?:\+ )?[A-Z][\w.+-]*){1,2}|soft label|rate limit/g, // Hugging Face, UMAP + HDBSCAN
  /\uff08[^\uff08\uff09]{1,12}\uff09/g, // a short note: （BH 校正）
  /[A-Z][a-z]+ 等人\uff08\d{4}\uff09/g, // a citation: Amsl 等人（2023）
  /\d[\d.,]* → \d[\d.,]* \p{Script=Han}/gu, // a change and its unit: 30 → 2 分鐘
  /預計 [\d.]+ \p{Script=Han}/gu, // a date to come: 預計 2027.07 畢業
  /\p{Script=Han}{2,3} \d+\.\d+%?/gu, // what a score measures and the score: 流暢性 0.89, 成功率 97.1%
];
// A figure and what it counts: 78K 筆, 52 個, 2020–2023 年. A percentage counts nothing, nor does the
// year of an event (2026 中國工業工程學會).
const NUMBER_AND_UNIT = /(?<![\w.,\u2013-])(?!20\d\d (?![年屆]))\d[\d.,+\u2013-]*[A-Za-z]? (?=\p{Script=Han})/gu;
// A one-character word and the name or figure beside it: what governs one (以 QLoRA, 為 73,828) does
// not end a line, and what belongs to one (LLM 的, BiLSTM 後) does not start one.
const LEAD_AND_NAME = new RegExp(`[${LEADS}] [A-Za-z\\d][\\w.,+%\u2013-]*`, "g");
const NAME_AND_FOLLOWER = /[\w.+%-]+ [的了等後](?!人)/g;

// Latin words and numbers (Node.js, 114-1) are kept whole at the end of a text.
const LATIN = /[A-Za-z0-9._+#-]/;
// A closing bracket, full-width or ASCII, and the opening it pairs with.
const PAIRS: Record<string, string> = { "\uff09": "\uff08", ")": "(" };

/**
 * Where the end of `text` that has to stay on one line begins: its last four characters
 * (closing punctuation and spaces aside). Chromium's text-wrap: pretty only keeps a single character off the
 * last line, so a paragraph could still end on two or three. A short bracketed note at the end (a
 * baseline figure, a date) belongs to it whole.
 */
function tailStart(text: string): number {
  const chars = Array.from(text);
  let start = chars.length;
  let kept = 0;
  while (start > 0 && kept < 4) {
    start -= 1;
    if (!/\s/.test(chars[start]) && !CLOSING.test(chars[start])) kept += 1;
  }
  while (start > 0 && LATIN.test(chars[start]) && LATIN.test(chars[start - 1])) start -= 1;
  while (start > 0 && OPENING.test(chars[start - 1])) start -= 1;
  const opening = PAIRS[chars[chars.length - 1]];
  const note = opening ? chars.lastIndexOf(opening) : -1;
  if (note >= 0 && note < start && chars.length - note <= 16) start = note;
  return chars.slice(0, start).join("").length;
}

/** Stretches [start, end) of `text` that stay on one line whole, in order and apart. */
function wholeStretches(text: string): [number, number][] {
  const stretches = (pattern: RegExp, extra = 0) =>
    Array.from(text.matchAll(pattern), (match): [number, number] => [match.index, match.index + match[0].length + extra]);
  const names = NAMES.flatMap((pattern) => stretches(pattern)).sort((a, b) => a[0] - b[0]);
  // "LLaMA 3 8B 生成": the figure belongs to the name, not to what follows.
  const figures = stretches(NUMBER_AND_UNIT, 1).filter(([start]) => !names.some((name) => start > name[0] && start < name[1]));

  const tail: [number, number] = [tailStart(text), text.length];

  const merged: [number, number][] = [];
  const all = [...names, ...figures, ...stretches(LEAD_AND_NAME), ...stretches(NAME_AND_FOLLOWER), tail];
  for (const [start, end] of all.sort((a, b) => a[0] - b[0])) {
    const last = merged.at(-1);
    if (last && start < last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

/** A piece of a text: `whole` ones never wrap, and a line may break before one with `breakBefore`. */
export type Piece = { text: string; whole: boolean; breakBefore: boolean };

/** Cuts `text` into the pieces that lines are made of; joined together they are `text` again. */
export function lineBreakPieces(text: string): Piece[] {
  if (!text) return [];
  const whole = wholeStretches(text);
  const breaks = new Set(wordBreaks(text).filter((at) => !whole.some(([start, end]) => at > start && at < end)));
  const starts = new Set([0, ...breaks, ...whole.flat()]);
  starts.delete(text.length);
  const cuts = Array.from(starts).sort((a, b) => a - b);
  return cuts.map((at, index) => ({
    text: text.slice(at, cuts[index + 1] ?? text.length),
    whole: whole.some(([start]) => start === at),
    breakBefore: breaks.has(at),
  }));
}

const BREAK = "\u200b"; // zero-width space
/** Spaces and hyphens that a line may not break at: no-break spaces and word joiners. */
const unbroken = (text: string) => text.replace(/ /g, "\u00a0").replace(/[-\u2013]/g, "$&\u2060");

/**
 * The same pieces as one string, for text that is laid out but not read (the loading skeletons'):
 * a zero-width space where a line may break, and nothing it could break at inside a whole piece.
 */
export function withBreakMarks(text: string): string {
  return lineBreakPieces(text)
    .map((piece) => `${piece.breakBefore ? BREAK : ""}${piece.whole ? unbroken(piece.text) : piece.text}`)
    .join("");
}

/** Phrases as one string that breaks only between them. */
export function phraseBreakMarks(phrases: readonly string[]): string {
  return phrases.map((phrase) => `${unbroken(phrase.trimEnd())}${phrase.endsWith(" ") ? " " : ""}`).join(BREAK);
}
