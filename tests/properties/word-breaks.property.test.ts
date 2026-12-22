// Where a line of Chinese may break (lib/word-breaks.ts). Left alone, a browser breaks it between any
// two characters, so 「生成」 ended up on two lines and a line opened on 「授，」 (the end of 指導教授).
// tests/e2e/line-breaks.e2e.mjs checks that the text on the pages follows these rules.
import assert from "node:assert/strict";
import test from "node:test";
import fc from "fast-check";
import { lineBreakPieces, phraseBreakMarks, withBreakMarks, wordBreaks } from "../../lib/word-breaks";

const CLOSING = "，。、；：！？）」』》｜";
const OPENING = "（「『《";

/** Site-like copy: words, one-character words, names, figures and punctuation in any order. */
const copy = fc
  .array(
    fc.constantFrom(
      ..."消費者 行銷文案 生成 指導教授 工作流程 準確率 系統 分析 模型 學會 作品 進度報告 的 與 以 把 在 後 每 鐘 莓".split(" "),
      ...["LLaMA 3 8B", " QLoRA ", " n8n ", "GPT-OSS-20B", " 78K 筆", " 88.13% ", "（BH 校正）", "2020–2023 年", " "],
      ...`${CLOSING}${OPENING}`,
    ),
    { maxLength: 24 },
  )
  .map((parts) => parts.join(""));

/** Every offset where a line of `text` can end: the breaks between words, and after a space or closing punctuation. */
function lineEnds(text: string): Set<number> {
  const ends = new Set<number>();
  let start = 0;
  for (const piece of lineBreakPieces(text)) {
    if (piece.breakBefore) ends.add(start);
    for (let at = piece.whole ? piece.text.length : 1; at <= piece.text.length; at += 1) {
      const next = text[start + at];
      if (next !== undefined && !CLOSING.includes(next) && (/\s/.test(text[start + at - 1]) || CLOSING.includes(text[start + at - 1]))) ends.add(start + at);
    }
    start += piece.text.length;
  }
  return ends;
}

/** The words of `text` that some line can end inside of. */
const splitWords = (text: string, words: string[]) =>
  words.filter((word) => {
    const start = text.indexOf(word);
    assert.notEqual(start, -1, `「${text}」 has no 「${word}」`);
    return Array.from(lineEnds(text)).some((end) => end > start && end < start + word.length);
  });

test("the pieces of a text are the text again, and so is the marked string without its marks", () => {
  fc.assert(
    fc.property(fc.oneof(copy, fc.string({ unit: "grapheme" })), (text) => {
      assert.equal(lineBreakPieces(text).map((piece) => piece.text).join(""), text);
      fc.pre(!/[\u00a0\u200b\u2060]/.test(text));
      assert.equal(withBreakMarks(text).replace(/[\u200b\u2060]/g, "").replace(/\u00a0/g, " "), text);
    }),
    { numRuns: 1000 },
  );
});

test("no line starts with closing punctuation or one or two characters before it, and none ends with an opening mark", () => {
  fc.assert(
    fc.property(copy, (text) => {
      for (const at of wordBreaks(text)) {
        const line = text.slice(at);
        const shown = `「${text.slice(0, at)}⏎${line}」`;
        assert.ok(!CLOSING.includes(line[0]) && !OPENING.includes(text[at - 1]), shown);
        assert.doesNotMatch(line, new RegExp(`^[^\\s${CLOSING}]{1,2}[${CLOSING}]`), shown);
      }
    }),
    { numRuns: 1000 },
  );
});

test("no text ends on a line of three characters or fewer, unless that is all of it", () => {
  const count = (text: string) => Array.from(text.replace(new RegExp(`[\\s${CLOSING}]`, "g"), "")).length;
  fc.assert(
    fc.property(copy, (text) => {
      const last = Math.max(0, ...lineEnds(text.trimEnd()));
      const kept = count(text.slice(last));
      assert.ok(kept >= Math.min(4, count(text)), `「${text.slice(0, last)}⏎${text.slice(last)}」`);
    }),
    { numRuns: 1000 },
  );
});

test("words, names and figures of the site's own copy are never split", () => {
  const cases: [string, string[]][] = [
    ["解析消費者評論中的偏好，為不同消費者生成更貼近需求的產品行銷文案。", ["消費者", "生成", "更貼近", "行銷文案。"]],
    ["帶領畢業專題時，每週彙整兩次進度報告給指導教授，並安排組員分工。", ["每週", "指導教授，", "組員分工。"]],
    ["實習時撰寫交接文件，整理憑證到期日、token 更新方式與待辦事項，讓同事能接手維運。", ["更新", "方式", "待辦事項，", "接手維運。"]],
    ["每週分析 GA4 漏斗；通過 Fisher 檢定（BH 校正）且經人工核准的建議，才帶入下一輪生成。", ["（BH 校正）", "下一輪生成。"]],
    ["以 QLoRA 於 78K 筆行銷文本微調 LLaMA 3 8B，結合情感分析與分群建立偏好特徵。", ["以 QLoRA", "於 78K 筆", "LLaMA 3 8B", "偏好特徵。"]],
    ["蒸餾到輕量的 BiLSTM 後，意圖分類準確率由 88.13% 提升至 92.76%。", ["BiLSTM 後", "準確率", "由 88.13%", "92.76%"]],
    ["搭配 UMAP + HDBSCAN 的分群品質。", ["UMAP + HDBSCAN 的", "分群品質。"]],
    ["資料來源：Amsl 等人（2023），引自論文第一章", ["Amsl 等人（2023）"]],
    ["整理 2020–2023 年每日用電資料", ["2020–2023 年"]],
    ["於 2025 中國工業工程學會年會暨學術研討會進行口頭發表", ["中國工業工程學會", "年會", "研討會"]],
    ["台灣作業研究學會大專校院專題競賽", ["台灣作業研究學會", "大專校院", "專題競賽"]],
  ];
  for (const [text, whole] of cases) assert.deepEqual(splitWords(text, whole), [], text);
  // And a line does break between them: before 生成 and before the organiser's name, after its year.
  assert.ok(lineEnds("為不同消費者生成更貼近需求的產品").has("為不同消費者".length));
  assert.ok(lineEnds("2026 中國工業工程學會年會暨學術研討會").has("2026 ".length));
});

test("a list of phrases breaks only between them", () => {
  fc.assert(
    fc.property(fc.array(copy.filter((text) => text.trim() !== ""), { minLength: 1, maxLength: 5 }), (phrases) => {
      const marked = phraseBreakMarks(phrases);
      const parts = marked.split("\u200b");
      assert.equal(parts.length, phrases.length);
      parts.forEach((part, index) => {
        assert.ok(!/\s(?=\S)/.test(part.replace(/\u00a0/g, "")), `a space inside 「${part}」 lets the line break there`);
        assert.equal(part.replace(/\u2060/g, "").replace(/\u00a0/g, " ").trimEnd(), phrases[index].trimEnd());
      });
    }),
  );
});
