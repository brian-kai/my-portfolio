// Content properties of every rendered page (run `npm run build` first; see docs/TESTING.md).
// Each rule generalizes a content bug fixed before:
// - figures that drifted between pages, the diagram and the source documents (9646ff2, 12e6826)
// - derived claims (+27%, +4.63 pp) that must follow from the figures they compare
// - claims that contradicted the source documents (a12b194)
// - links to pages, files or sections that were removed or renamed (12e6826, 26edd7f, b46c7a0)
// - the newest-first experience timeline and its filter counts (26edd7f, 24b1b87)
// - the contact address, which must never be harvestable from the HTML (b46c7a0)
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { decodeEntities, fetchText, nextClientIp, sitemapPaths, startServer, visibleText, withoutBreakMarks } from "./harness.mjs";

const PORT = Number(process.env.E2E_CONTENT_PORT ?? 3102);

let server;
/** @type {Map<string, {html: string, text: string}>} */
const pages = new Map();

before(async () => {
  server = await startServer(PORT);
  for (const path of await sitemapPaths(server.baseUrl)) {
    const { response, text: html } = await fetchText(server.baseUrl, path);
    assert.equal(response.status, 200, `${path} answered ${response.status}`);
    assert.equal((html.match(/<h1\b/gi) ?? []).length, 1, path);
    assert.ok(!html.includes("頁面載入時發生錯誤"), path);
    if (path !== "/") assert.match(html, /aria-label="Breadcrumb"/, path);
    pages.set(path, { html, text: visibleText(html) });
  }
  assert.ok(pages.size >= 2, "the sitemap lists the pages");
});

after(async () => {
  await server?.stop();
});

/** Text of each element on its own line, so a rule can look at one statement at a time. */
function textBlocks(html) {
  return decodeEntities(
    withoutBreakMarks(html.replace(/<(script|style|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi, "\n"))
      .replace(/<[^>]+>/g, "\n")
      .replace(/&nbsp;/g, " "),
  )
    .split(/\n|。/)
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

const ids = (html) => new Set(Array.from(html.matchAll(/\sid="([^"]+)"/g), ([, id]) => decodeEntities(id)));

// ---------------------------------------------------------------------------------------------

const EMAIL_ADDRESS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/;

test("no page's HTML contains an email address or a mailto: link", async () => {
  const { text: notFoundHtml } = await fetchText(server.baseUrl, "/no-such-page");
  for (const [path, { html }] of [...pages, ["/no-such-page (404)", { html: notFoundHtml }]]) {
    const leaked = html.match(EMAIL_ADDRESS);
    assert.equal(leaked, null, `${path} leaks an address (${leaked?.[0]})`);
    assert.doesNotMatch(html, /mailto:/i, `${path} has a mailto: link`);
  }
});

test("every link on every page reaches a page or file, and every #fragment names an element on it", async () => {
  const targets = new Map(); // path -> Set of fragments (and the pages that link there)
  for (const [from, { html }] of pages) {
    for (const [, raw] of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) {
      const href = decodeEntities(raw);
      if (/^https?:\/\//i.test(href)) continue;
      const url = new URL(href, `${server.baseUrl}${from}`);
      assert.equal(url.origin, server.baseUrl, `${from} links off-site with ${href}`);
      if (!targets.has(url.pathname)) targets.set(url.pathname, new Map());
      if (url.hash) targets.get(url.pathname).set(decodeURIComponent(url.hash.slice(1)), from);
    }
  }
  assert.ok(targets.size > pages.size, "pages link to each other and to files");

  for (const [path, fragments] of targets) {
    const known = pages.get(path);
    const response = known ? null : await fetch(`${server.baseUrl}${path}`, { method: "HEAD", headers: { "x-forwarded-for": nextClientIp() } });
    if (response) {
      assert.equal(response.status, 200, `${path} answered ${response.status}`);
      if (/\.pdf$/i.test(path)) {
        assert.match(response.headers.get("content-type") ?? "", /^application\/pdf/, path);
        assert.equal(response.headers.get("x-content-type-options"), "nosniff", path);
      }
    }
    const html = known?.html ?? (fragments.size ? (await fetchText(server.baseUrl, path)).text : "");
    const present = ids(html);
    for (const [fragment, from] of fragments) {
      assert.ok(present.has(fragment), `${from} links to ${path}#${fragment}, which has no element with that id`);
    }
  }
});

test("every image on every page has a source, a text alternative and the room it takes, before any script runs", async () => {
  const { text: notFoundHtml } = await fetchText(server.baseUrl, "/no-such-page");
  let seen = 0;
  for (const [path, { html }] of [...pages, ["/no-such-page (404)", { html: notFoundHtml }]]) {
    for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
      seen += 1;
      const value = (name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`, "i"))?.[1];
      assert.match(value("src") ?? "", /^\/./, `${path}: ${tag}`);
      if (value("srcset") !== undefined) for (const candidate of value("srcset").split(",")) assert.match(candidate.trim(), /^\/\S+ \S+$/, `${path}: ${tag}`);
      assert.notEqual(value("alt"), undefined, `${path} has an image without alt: ${tag}`);
      for (const side of ["width", "height"]) assert.ok(Number(value(side)) > 0, `${path} has an image without a ${side}: ${tag}`);
    }
  }
  assert.ok(seen > pages.size * 2, `${seen} images on ${pages.size} pages`);
});

// ---------------------------------------------------------------------------------------------
// Figures. A comparison is stated as "<metric> +<gain>% <value> 基準 <baseline>"; any other page
// that quotes the metric must use the same value and gain, and every gain must follow from the
// numbers it compares (rounded to a whole percent).
// ---------------------------------------------------------------------------------------------

const METRIC = String.raw`BLEU-[1-4]|METEOR|ROUGE-(?:1|2|L)|Precision|Recall|F1|SCC|PCC`;

/** The only values each metric takes anywhere on the site: this study's results and the
 *  comparisons it cites. A drifted copy of a figure is a value outside this list. */
const METRIC_VALUES = {
  "BLEU-2": ["15.11"],
  "BLEU-3": ["18.92"],
  "BLEU-4": ["14.44"],
  METEOR: ["23.62", "16.16"],
  "ROUGE-1": ["29.25"],
  "ROUGE-L": ["22.34"],
  Precision: ["0.80"],
  Recall: ["0.80"],
  F1: ["0.79"],
  SCC: ["0.790"],
  PCC: ["0.749"],
};

/** "BLEU-4 14.44", "BLEU-4 +27% 14.44", "PCC（皮爾森相關） 0.749", "METEOR（基準 14.44） 23.62". */
function metricMentions(text) {
  const pattern = new RegExp(String.raw`(?<![\w-])(${METRIC})(?![\w-])\s*(?:（[^）]{0,20}）\s*)?(?:\+\d+%\s*)?(\d+\.\d+)`, "g");
  return Array.from(text.matchAll(pattern), ([, metric, value]) => ({ metric, value }));
}

/** Text of the SVG diagrams a page shows (their figures are part of the page too, 9646ff2). */
async function svgTexts(html) {
  const sources = new Set(Array.from(html.matchAll(/\/_next\/static\/media\/[^"'\s)]+\.svg/g), ([source]) => source));
  const texts = [];
  for (const source of sources) {
    const { text: svg } = await fetchText(server.baseUrl, source);
    const nodes = Array.from(svg.matchAll(/>([^<>]+)</g), ([, node]) => decodeEntities(node).trim()).filter(Boolean);
    // The diagram's evaluation strip puts each value above its label.
    const swapped = nodes.map((node, index) => (/^\d+\.\d+$/.test(node) && new RegExp(`^(?:${METRIC})$`).test(nodes[index + 1] ?? "") ? `${nodes[index + 1]} ${node}` : node));
    texts.push(swapped.join("\n"));
  }
  return texts;
}

test("every metric figure on any page or diagram is one of the recorded results", async () => {
  const seen = new Map(Object.keys(METRIC_VALUES).map((metric) => [metric, new Set()]));
  for (const [path, { html, text }] of pages) {
    for (const source of [text, ...(await svgTexts(html))]) {
      for (const { metric, value } of metricMentions(source)) {
        assert.ok(METRIC_VALUES[metric]?.includes(value), `${path}: ${metric} ${value} is not a recorded result (${METRIC_VALUES[metric]})`);
        seen.get(metric).add(value);
      }
    }
  }
  for (const [metric, values] of Object.entries(METRIC_VALUES)) {
    for (const value of values) assert.ok(seen.get(metric).has(value), `${metric} ${value} is recorded but never shown; update METRIC_VALUES`);
  }
});

const percentGain = (value, baseline) => Math.round((Number(value) / Number(baseline) - 1) * 100);

test("every relative gain is the rounded ratio of the figures it compares, wherever it is quoted", () => {
  const comparisons = new Map();
  for (const [path, { text }] of pages) {
    const pattern = new RegExp(String.raw`(${METRIC})\s*\+(\d+)%\s*(\d+\.\d+)\s*基準\s*(\d+\.\d+)`, "g");
    for (const [, metric, gain, value, baseline] of text.matchAll(pattern)) {
      assert.equal(Number(gain), percentGain(value, baseline), `${path}: ${metric} ${value} vs ${baseline} is +${percentGain(value, baseline)}%, not +${gain}%`);
      comparisons.set(metric, { gain: Number(gain), value });
    }
  }
  assert.ok(comparisons.size >= 3, "the comparison table was found");

  // Summaries elsewhere: "BLEU-4 14.44、METEOR 23.62，分別高出既有基準 27% 與 64%".
  let summaries = 0;
  for (const [path, { text }] of pages) {
    const pattern = new RegExp(String.raw`(${METRIC}) (\d+\.\d+)、(${METRIC}) (\d+\.\d+)，分別高出[^0-9]{0,12} (\d+)% 與 (\d+)%`, "g");
    for (const [, metricA, valueA, metricB, valueB, gainA, gainB] of text.matchAll(pattern)) {
      summaries += 1;
      for (const [metric, value, gain] of [[metricA, valueA, gainA], [metricB, valueB, gainB]]) {
        const source = comparisons.get(metric);
        assert.ok(source, `${path} summarizes ${metric}, which no comparison states`);
        assert.equal(value, source.value, `${path}: ${metric} is ${value} here but ${source.value} in the comparison`);
        assert.equal(Number(gain), source.gain, `${path}: ${metric} gain is ${gain}% here but ${source.gain}% in the comparison`);
      }
    }
  }
  assert.ok(summaries >= 1, "the homepage summary was found");
});

test("every percentage-point gain is the difference of two accuracies stated on the same page", () => {
  let claims = 0;
  for (const [path, { text }] of pages) {
    const percentages = Array.from(text.matchAll(/(\d+\.\d+)%/g), ([, value]) => Number(value));
    for (const [, gain] of text.matchAll(/\+\s?(\d+\.\d+)\s?(?:pp|個百分點)/g)) {
      claims += 1;
      const found = percentages.some((from) => percentages.some((to) => Math.abs(to - from - Number(gain)) < 0.005));
      assert.ok(found, `${path}: +${gain} pp is not the difference of any two percentages on the page`);
    }
    for (const [, from, to] of text.matchAll(/(\d+\.\d+)%\s?→\s?(\d+\.\d+)%/g)) {
      assert.ok(Number(to) >= Number(from), `${path}: ${from}% → ${to}% is presented as a gain`);
    }
  }
  assert.ok(claims >= 2, "the gains were found");
});

// ---------------------------------------------------------------------------------------------
// The n8n workflow count follows the panorama on /marketing-automation, whose header reads
// "2026-09-27 檢視 | 88 個未封存流程 · 52 啟用 · 36 停用". The résumé PDF predates that review and
// still says 51, so its figure must not come back.
// ---------------------------------------------------------------------------------------------

const N8N_WORKFLOWS = "52";

/** "52 個 n8n 工作流程", "52 個 n8n 自動化流程", "（52 個 n8n 流程）", and a stat pair: its label (<dt>) comes before
 *  its value (<dd>) in the HTML, so the text reads "n8n 工作流程 52". Whole numbers are captured: "1,052" is not 52. */
const N8N_COUNT = /(\d+(?:[.,]\d+)*)\s*個\s*n8n\s*(?:工作|自動化)?流程|n8n\s*(?:工作|自動化)?流程\s*(\d+(?:[.,]\d+)*)/g;

test("every n8n workflow count on any page, in text, description or alt text, is the panorama's 52", () => {
  const stating = new Set();
  for (const [path, { html, text }] of pages) {
    // The description and share cards (<meta content>), alt and aria text are not in the visible text.
    const attributes = Array.from(html.matchAll(/\s(?:content|alt|aria-label|title)="([^"]*)"/g), ([, value]) => decodeEntities(value));
    for (const source of [text, ...attributes]) {
      for (const [statement, count, pairCount] of source.matchAll(N8N_COUNT)) {
        const stated = count ?? pairCount;
        assert.equal(stated, N8N_WORKFLOWS, `${path}: "${statement}" says ${stated} n8n workflows; the panorama shows ${N8N_WORKFLOWS} active`);
        stating.add(path);
      }
    }
  }
  assert.ok(stating.size >= 1, "no page states the n8n workflow count");
});

// ---------------------------------------------------------------------------------------------
// Claims checked against the source documents (a12b194).
// ---------------------------------------------------------------------------------------------

test("ICCCM is described as accepted for presentation, never as a publication", () => {
  const publication = /publish|publication|論文獲|期刊|刊登|收錄/i;
  for (const [path, { html }] of pages) {
    const blocks = textBlocks(html);
    blocks.forEach((block, index) => {
      if (!/ICCCM/.test(block)) return;
      for (const neighbour of blocks.slice(Math.max(0, index - 1), index + 2)) {
        assert.doesNotMatch(neighbour, publication, `${path}: "${neighbour}" calls the ICCCM work a publication`);
      }
    });
  }
});

test("the Google Data Analytics certificate is never credited with R", () => {
  const namesR = (item) => /^R(?:語言)?(?=$|[\s(（])/i.test(item.trim());
  let matched = 0;
  for (const [path, { html }] of pages) {
    for (const block of textBlocks(html)) {
      const listed = /Google Data Analytics[^：:]*[：:]\s*(.+)$/.exec(block)?.[1];
      if (!listed) continue;
      matched += 1;
      const items = listed.split(/[、,，/]/);
      assert.ok(!items.some(namesR), `${path}: "${block}" lists R`);
    }
    const certsSection = html.match(/<section\b[^>]*\bid="certificates"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? "";
    for (const card of certsSection.split(/<li\b[^>]*class="[^"]*\bsurface-card-interactive\b[^"]*"[^>]*>/).slice(1)) {
      const text = visibleText(card);
      if (!/Google Data Analytics/.test(text) || !/Coursera/i.test(text)) continue;
      matched += 1;
      const tags = Array.from(card.matchAll(/<li\b[^>]*class="[^"]*\btag-chip\b[^"]*"[^>]*>([\s\S]*?)<\/li>/g), ([, tag]) => visibleText(tag));
      assert.ok(tags.length > 0, `${path}: Google Data Analytics card has no tags`);
      assert.ok(!tags.some(namesR), `${path}: Google Data Analytics card lists R (${tags.join(", ")})`);
    }
  }
  assert.ok(matched >= 2, `expected at least 2 Google Data Analytics entries, found ${matched}`);
});

// Chinese copy takes full-width brackets（…）like the rest of its punctuation; the diagram had half-width ones.
test("brackets beside Chinese are full-width on every page, in its descriptions and alt texts, and in its diagrams", async () => {
  const halfWidth = /[(][^()]*\p{Script=Han}|\p{Script=Han}[^()]*[)]|\p{Script=Han}\s*[(]|[)]\s*\p{Script=Han}/u;
  for (const [path, { html }] of pages) {
    const attributes = Array.from(html.matchAll(/\s(?:alt|title|content|aria-label)="([^"]*)"/g), ([, value]) => decodeEntities(value));
    const diagrams = (await svgTexts(html)).flatMap((text) => text.split("\n"));
    for (const text of [...textBlocks(html), ...attributes, ...diagrams]) assert.doesNotMatch(text, halfWidth, `${path}: half-width brackets in "${text}"`);
  }
});

test("the LLaMA diagram names its three marketplaces in one line of text", async () => {
  for (const path of ["/", "/llama-marketing-system"]) {
    const lines = (await svgTexts(pages.get(path).html)).flatMap((text) => text.split("\n"));
    const named = lines.filter((line) => /Amazon|Walmart|eBay/.test(line));
    assert.deepEqual(named, ["Amazon · Walmart · eBay"], path);
  }
});

test("the Operations Research Society is spelled 台灣作業研究學會 in text and alt text", () => {
  for (const [path, { html }] of pages) {
    assert.doesNotMatch(decodeEntities(html), /臺灣作業研究學會/, `${path} misspells the society's name`);
  }
});

// ---------------------------------------------------------------------------------------------
// The experience timeline: newest first, and the filter tabs count what the list shows.
// ---------------------------------------------------------------------------------------------

test("the experience timeline is newest first and its filter counts match its entries", () => {
  const { text } = pages.get("/");
  const month = (value) => {
    const [year, monthNumber] = value.split(".").map(Number);
    return year * 12 + monthNumber;
  };
  // A period renders as "2025.09 – 2026.01" (<DateRange> sets the en dash in its own element); the
  // featured entry has a "Featured" label before its kind badge.
  const entries = Array.from(text.matchAll(/(\d{4}\.\d{2})(?:\s*–\s*(\d{4}\.\d{2}))? (?:Featured )?(Work|Research|Teaching|Speaking|Club) /g), ([, start, end, kind]) => ({
    start: month(start),
    end: month(end ?? start),
    kind,
  }));
  assert.ok(entries.length >= 2, "the timeline was found");
  for (let index = 1; index < entries.length; index += 1) {
    const [newer, older] = [entries[index - 1], entries[index]];
    // Newest first by start date; entries that end together may lead with the longer one.
    assert.ok(newer.start >= older.start || newer.end === older.end, `entry ${index} starts after the entry above it`);
  }

  // Two groups (app/experience-timeline.tsx): 工作與研究 = Work + Research; 教學與分享 = Teaching +
  // Speaking + Club. Every kind is in exactly one group, so 全部 is the sum of the two.
  const counts = /全部 (\d+) 工作與研究 (\d+) 教學與分享 (\d+)/.exec(text);
  assert.ok(counts, "the filter tabs were found");
  const [all, workResearch, teachingSharing] = counts.slice(1).map(Number);
  const count = (...kinds) => entries.filter((entry) => kinds.includes(entry.kind)).length;
  assert.deepEqual(
    { all, workResearch, teachingSharing },
    { all: entries.length, workResearch: count("Work", "Research"), teachingSharing: count("Teaching", "Speaking", "Club") },
  );
});

// Under 全部 the timeline opens on its newest entries and keeps the rest behind 展開其餘 n 項教學與活動經歷（共 m 項）.
// The Skills section links the 國科會 project's works to #experience, and the internship is the
// featured entry, so both must be among the entries a reader sees without expanding.
const TIMELINE_SHOWN = 4;
const TIMELINE_ALWAYS_SHOWN = ["AI 工作流程研究實習生", "國科會研究計畫助理"];

test("under 全部 the timeline shows its four newest entries, the internship and the 國科會 role among them, and keeps the rest in the page behind a button that says what they are", () => {
  const { html } = pages.get("/");
  const experience = html.slice(html.indexOf('id="experience"'), html.indexOf('id="certificates"'));
  // The timeline is the Experience section's one ordered list; collapsed entries stay in the HTML
  // with the hidden attribute, so the entries and the filter counts above still describe all of it.
  const lists = Array.from(experience.matchAll(/<ol\b[\s\S]*?<\/ol>/g), ([list]) => list);
  assert.equal(lists.length, 1, `the timeline is ${lists.length} lists, not one`);
  const items = lists[0]
    .split(/<li\b/)
    .slice(1)
    .map((item) => ({ hidden: /^[^>]*\shidden(?:="[^"]*")?[\s>]/.test(item), text: visibleText(`<li${item}`) }));
  assert.ok(items.length > TIMELINE_SHOWN, `the timeline has only ${items.length} entries`);
  const shown = items.slice(0, TIMELINE_SHOWN);
  assert.deepEqual(items.map((item) => item.hidden), items.map((_, index) => index >= TIMELINE_SHOWN), "the shown entries are not the newest four");
  for (const title of TIMELINE_ALWAYS_SHOWN) {
    assert.ok(shown.some((item) => item.text.includes(title)), `${title} is not among the entries shown without expanding`);
  }
  const counts = visibleText(experience).match(/展開其餘 (\d+) 項教學與活動經歷 ?（共 (\d+) 項）/)?.slice(1).map(Number);
  assert.deepEqual(counts, [items.length - TIMELINE_SHOWN, items.length], "the button does not count the folded entries and all of them");
  // 教學與活動經歷 is what the button promises, so no job or research project may be folded away behind it.
  for (const { text } of items.slice(TIMELINE_SHOWN)) assert.match(text, / (?:Teaching|Speaking|Club) /, `"${text}" is neither teaching nor an activity`);
});

// ---------------------------------------------------------------------------------------------
// The role the site names: one label, AI Engineer, in the hero headline, the header brand of every
// page, the title, the share card and the structured data. Every icon on the site is an SVG, so no
// page renders a system emoji (the hero's 👋 was the last one).
// ---------------------------------------------------------------------------------------------

const ROLE = "AI Engineer";

test("the homepage's headline, title and structured data name the role AI Engineer, and every page's header agrees", () => {
  const { html } = pages.get("/");
  const headline = visibleText(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? "");
  assert.equal(headline, ROLE, `the hero headline reads "${headline}"`);
  const title = decodeEntities(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "");
  assert.ok(title.endsWith(`| ${ROLE}`), `the homepage's title "${title}" does not end with the role`);
  const person = JSON.parse(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? "{}");
  assert.equal(person.jobTitle, ROLE, `the structured data's jobTitle is "${person.jobTitle}"`);
  for (const [path, { text }] of pages) {
    assert.ok(text.includes(`Kevin Huang ${ROLE}`), `${path}: the header brand does not name the role beside the name`);
  }
});

test("no page renders a system emoji: the site's icons are SVG", () => {
  for (const [path, { html }] of pages) {
    const emoji = /\p{Emoji_Presentation}|️/u.exec(html)?.[0];
    assert.ok(!emoji, `${path} renders the emoji ${emoji}`);
  }
});

// ---------------------------------------------------------------------------------------------
// Share metadata: a link to any page previews and canonicalizes as that page, not the homepage.
// ---------------------------------------------------------------------------------------------

test("every page's title, description, canonical URL and share card describe that page", () => {
  const meta = (html, attribute, name) =>
    decodeEntities(new RegExp(`<meta ${attribute}="${name}" content="([^"]*)"`).exec(html)?.[1] ?? "");
  const titles = new Set();
  const descriptions = new Set();
  for (const [path, { html }] of pages) {
    const title = decodeEntities(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "");
    const description = meta(html, "name", "description");
    const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];
    assert.ok(title && description, `${path} has no title or description`);
    assert.ok(canonical, `${path} has no canonical URL`);
    assert.equal(new URL(canonical).pathname, path, `${path} declares ${canonical} as canonical`);
    assert.equal(meta(html, "property", "og:url"), canonical, `${path}: og:url is not the page's own URL`);
    for (const [attribute, prefix] of [["property", "og"], ["name", "twitter"]]) {
      assert.equal(meta(html, attribute, `${prefix}:title`), title, `${path}: ${prefix}:title is not the page's title`);
      assert.equal(meta(html, attribute, `${prefix}:description`), description, `${path}: ${prefix}:description is not the page's description`);
      assert.match(meta(html, attribute, `${prefix}:image`), /^https:\/\/.+-image/, `${path} has no ${prefix}:image`);
    }
    assert.ok(!titles.has(title), `${path} repeats the title "${title}"`);
    assert.ok(!descriptions.has(description), `${path} repeats another page's description`);
    titles.add(title);
    descriptions.add(description);
  }
});

test("every page can be reached from the homepage by following links", () => {
  const reached = new Set(["/"]);
  const queue = ["/"];
  while (queue.length) {
    const { html } = pages.get(queue.shift());
    for (const [, raw] of html.matchAll(/<a\b[^>]*?\shref="(\/[^"#?]*)/g)) {
      const path = decodeEntities(raw).replace(/(.)\/$/, "$1");
      if (pages.has(path) && !reached.has(path)) {
        reached.add(path);
        queue.push(path);
      }
    }
  }
  assert.deepEqual([...pages.keys()].filter((path) => !reached.has(path)), [], "orphan pages");
});

test("off-site links are complete HTTPS destinations and profile links match JSON-LD", () => {
  const home = pages.get("/").html;
  const person = JSON.parse(home.match(/<script[^>]+type="application\/ld\+json"[^>]*>([^<]*)<\/script>/)[1]);
  const destinations = new Set();
  for (const [from, { html }] of pages) {
    for (const [, raw] of html.matchAll(/<a\b[^>]*?\shref="(https?:[^"]*)"/gi)) {
      const url = new URL(decodeEntities(raw));
      assert.equal(url.protocol, "https:", from);
      assert.equal(url.username + url.password, "", from);
      if (["github.com", "www.linkedin.com", "coursera.org"].includes(url.hostname)) assert.notEqual(url.pathname, "/", `${from}: placeholder ${url}`);
      assert.doesNotThrow(() => decodeURIComponent(url.pathname));
      destinations.add(url.href);
    }
  }
  assert.ok(person.sameAs.length > 0);
  for (const profile of person.sameAs) assert.ok(destinations.has(new URL(profile).href), profile);
});
