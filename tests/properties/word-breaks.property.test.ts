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
const splitWords = (text: string, words: string[]) => {
  const ends = Array.from(lineEnds(text));
  return words.filter((word) => {
    let start = text.indexOf(word);
    assert.notEqual(start, -1, `「${text}」 has no 「${word}」`);
    while (start !== -1) {
      if (ends.some((end) => end > start && end < start + word.length)) return true;
      start = text.indexOf(word, start + 1);
    }
    return false;
  });
};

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
    ["帶畢業專題時每週彙整兩次進度給指導教授，明確拆好組員分工。", ["每週", "指導教授，", "組員分工。"]],
    ["實習時把憑證到期日、token 更新方式與待辦整理成文件，讓同事直接接手維運。", ["到期日、", "更新", "方式", "接手維運。"]],
    ["每週看 GA4 漏斗，只把通過 Fisher 檢定（BH 校正）且人工確認過的建議帶進下一輪生成。", ["（BH 校正）", "下一輪生成。"]],
    ["用 QLoRA 在 78K 筆行銷文本上微調 LLaMA 3 8B，搭配情感分析與分群抓出消費者偏好特徵。", ["用 QLoRA", "在 78K 筆", "LLaMA 3 8B", "偏好特徵。"]],
    ["就直接問學長姐、翻文獻調整前處理跟超參數", ["學長姐、", "前處理", "超參數"]],
    ["直接匯出整理好的表格到 Google Sheets。", ["整理好的", "到 Google Sheets。"]],
    [
      "與 4 個發布平台（128 篇貼文、處理時間 30 → 2 分鐘、成功率 97.1%），並建立 GA4 數據回饋機制與完整維運交接文件。",
      ["與 4 個", "發布平台", "128 篇", "30 → 2 分鐘、", "成功率 97.1%", "數據回饋", "交接文件。"],
    ],
    ["人工評估流暢性 0.89、相關性 0.80。", ["流暢性 0.89、", "相關性 0.80。"]],
    ["逢甲大學 115 級校級榮譽學生（GPA 3.9 / 4.3，綜合學業與專題表現）", ["115 級", "GPA 3.9 / 4.3，", "專題表現"]],
    ["受邀向約 100 位大一新生分享修課規劃", ["約 100 位"]],
    ["逢甲大學工工碩士生（4+1，預計 2027.07 畢業）。", ["工工碩士生", "預計 2027.07 畢業"]],
    ["後來就往 NLP 和 LLM 發展。", ["往 NLP", "和 LLM"]],
    ["當資料庫與數據分析助教", ["數據分析"]],
    ["整合 Myers Diff 演算法、深度學習分類與 LLaMA 3", ["Myers Diff", "深度學習", "與 LLaMA 3"]],
    ["持續依 GA4 成效回饋迭代下一輪生成。", ["成效回饋", "下一輪生成。"]],
    ["某個專案的實作細節、研究合作或面試", ["研究合作"]],
    ["蒸餾到輕量的 BiLSTM 後，意圖分類準確率由 88.13% 提升至 92.76%。", ["BiLSTM 後", "準確率", "由 88.13%", "92.76%"]],
    ["搭配 UMAP + HDBSCAN 的分群品質。", ["UMAP + HDBSCAN 的", "分群品質。"]],
    ["資料來源：Amsl 等人（2023），引自論文第一章", ["Amsl 等人（2023）"]],
    ["整理 5 個廠域 2020–2023 年的每日用電資料（kWh）", ["5 個", "2020–2023 年", "（kWh）"]],
    ["於 2025 中國工業工程學會年會暨學術研討會進行口頭發表", ["中國工業工程學會", "年會", "研討會"]],
    ["台灣作業研究學會大專校院專題競賽", ["台灣作業研究學會", "大專校院", "專題競賽"]],
  ];
  for (const [text, whole] of cases) assert.deepEqual(splitWords(text, whole), [], text);
  // And a line does break between them: before 生成 and before the organiser's name, after its year.
  assert.ok(lineEnds("為不同消費者生成更貼近需求的產品").has("為不同消費者".length));
  assert.ok(lineEnds("2026 中國工業工程學會年會暨學術研討會").has("2026 ".length));
  // Nor is a word the dictionary cuts up (待 / 辦, 拆 / 好) stuck to the next one, which left what precedes it alone on a line.
  assert.ok(lineEnds("token 更新方式與待辦整理成文件，").has("token 更新方式與待辦".length));
  assert.ok(lineEnds("給指導教授，明確拆好組員分工。").has("給指導教授，明確拆好".length));
});

test("a list of phrases breaks only between them", () => {
  fc.assert(
    fc.property(fc.array(copy.filter((text) => text.trim() !== ""), { minLength: 1, maxLength: 5 }), (phrases) => {
      const marked = phraseBreakMarks(phrases);
      const parts = marked.split("\u200b");
      assert.equal(parts.length, phrases.length);
      parts.forEach((part, index) => {
        assert.ok(!/\s(?=\S)/.test(part.replace(/\u00a0/g, "")), `a space inside 「${part}」 lets the line break there`);
        assert.equal(
          part.replace(/\u2060/g, "").replace(/\u00a0/g, " "),
          `${phrases[index].trimEnd()}${phrases[index].endsWith(" ") ? " " : ""}`,
        );
      });
    }),
  );
});
