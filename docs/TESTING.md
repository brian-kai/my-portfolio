# Testing

Historical regressions are covered by **properties** checked against
generated inputs (fast-check), against every rendered page, or against the site in a real
browser, never against one hand-picked example.

| Suite | Command | Checks |
| --- | --- | --- |
| Types | `npm run typecheck` | Next.js route types, then `tsc`: a link to a page, section or file that does not exist fails |
| Unit and property | `npm test` | `tests/*.test.ts`, `tests/properties/*.test.ts` (fast-check) |
| End-to-end | `npm run build && npm run test:e2e` | `tests/e2e-server.mjs` (HTTP and security headers) and `tests/e2e/`, below |

| In `tests/e2e/` | Checks |
| --- | --- |
| `content`, `http` | every page's content and metadata; every method on every path |
| `browser` | layout, navigation and media in Chromium, phone and desktop |
| `pages` | every page and image loads, the first screen's photo first and each at the size it is drawn at; nothing moves while pages, images and fonts come; the site's own fonts draw every character; no page downloads again the scripts another has brought; a link brings its page whenever it is pressed |
| `opening` | the first screen is laid out before the rest of the page, and no reader has to wait for the rest |
| `skeleton` | the loading skeletons against their pages |
| `line-breaks` | where Chinese text wraps, every page at 21 widths from 320px to 1920px |
| `skills`, `section-nav`, `dialogs`, `interactions` | the interactive parts as state machines, in generated orders of mouse, touch and keyboard |
| `shell`, `access` | the parts all pages share; names, focus and axe in every state |
| `motion` | what a page costs at rest; what stands still behind a dialog; what fades in and what lights up under the mouse; reduced motion |

- **Replay a failure:** fast-check prints a seed when a property fails. Run
  `FC_SEED=<seed> npm test` to reproduce it, or set `FC_NUM_RUNS=10000` for a deeper search
  (the default is 300 cases per property; some properties ask for 1000–3000).
- **Browser suite:** after `npm ci`, run `npx playwright install chromium` or set
  `CHROMIUM_PATH` to a compatible local Chromium executable. Each suite starts its own `next start` on its own port
  (3099 and 3101 to 3114; the variable at the top of each file, e.g. `E2E_BROWSER_PORT`, overrides it), so
  suites, and parts of one picked with `--test-name-pattern`, can run side by side. A page still open after three
  minutes is closed and fails its test ("Chromium has locked it up"); if that happens, run the test again. Requests use
  documentation-range client IPs, one per request, so the proxy's rate limiter never interferes.
- **Pure logic is kept out of components.** Rules for links, arrows, section highlighting,
  back-to-top and the image viewer live in `lib/ui.ts`, where Chinese lines may break in
  `lib/word-breaks.ts`; the request filters, CSP and rate limiter live in `lib/security.ts`.
  Components measure the DOM and call them.
- **Invariants:** the rules the code relies on beyond these bug classes, and how each is proved
  or which counterexample refuted it, are listed in [INVARIANTS.md](INVARIANTS.md).
- **Benchmarks:** `npm run bench` (every critical HTTP path), `npm run bench:gate` (the proxy, the
  security helpers and the rate limiter in a flood) and `npm run bench:browser` (page loads in
  Chromium). Results and method are in [PERFORMANCE.md](PERFORMANCE.md).

## Bug classes and the properties that cover them

| Bug class (where it was fixed) | Property |
| --- | --- |
| Unsafe or off-site `href` values (#15) | `isSafeHref` accepts only http(s), mailto and same-origin paths, rejects every disguise of script schemes and protocol-relative prefixes, and accepts every real site path, URL and RFC 6068 address |
| JSON-LD ending its `<script>` element (#15) | `safeJsonLdStringify` round-trips any JSON value and never emits `<`, `>` or `&` |
| Scanner probes (#15) | `isBlockedProbePath` blocks the four probe families in any letter case and **any percent-encoding**, and blocks no file the site serves |
| Scanner user agents (#15) | blocked tokens match at word boundaries only; 20 real browser and crawler user agents pass |
| Spoofed Next.js internal headers (#15, CVE-2025-29927) | flagged iff any internal header is present, in any letter case |
| Client IP parsing (#15) | output is `unknown` or 1–64 safe characters; the first forwarded hop wins |
| Rate limiter memory and fairness (#15) | behaves exactly like an executable model on every request sequence; memory never exceeds capacity; a full table never locks out a new client |
| CSP (#15) | exact directive list and order; no nonce value can add, remove or weaken a directive; never `'unsafe-inline'` for scripts |
| Static headers (#15) | unique names, HSTS of at least a year with preload, framing denied consistently with the CSP |
| PDFs prefetched by `next/link` (cb9edfd, #13) | a PDF link is external in any letter case, query or fragment; no PDF is fetched before a click (browser) |
| Arrow wrapping onto its own line (303f2e0) | the last two characters travel with the arrow and the cut never splits a character (grapheme-safe) |
| Section highlighted on the hero (11c07f9, #13) | none above the first section, the section under the reading line, the last one at the end, never moving backwards while scrolling down (model and browser) |
| A sticky sidebar that scrolls away or is cut off | from 1024px the homepage's identity column stays at the top of the window wherever the page is scrolled, never overflows, and keeps its section nav, social links and copyright whole in the window at 1440 × 900, 1366 × 657, 1280 × 800 and 1024 × 768; a click on its nav lands the section and highlights it (browser) |
| Back-to-top covering content (f78fe91, #14) | never on the first screen, shown when scrolling up (also in many small steps) or at the end, hidden while reading down, stable under jitter |
| Phone image viewer (#13, #14) | fit shows the whole image and its frame without scrolling; on phones wide images open filling the height, frame included; zoom stays within [1, 6]; focus is trapped and returns on Esc (browser and properties) |
| Text too small (#13, #14) | no rendered text below 12px, no Chinese text below 14px, on any page, drawer or viewer (browser) |
| Missing pointer cursor (#14) | no enabled control shows the plain arrow cursor (browser) |
| Nav wrapping, sideways scroll (21054be, #13) | at any width from 320px: no horizontal overflow, exactly one nav (the menu button, the inline bar, or from 1024px the homepage's sidebar nav), the inline bar on one line (browser) |
| Doubled anchor offsets (#13) | every in-page target exists and lands just below the fixed nav, or 16px from the top on the homepage from 1024px, where it has no bar (browser) |
| Hero fading in (#13) | nothing on the first screen starts transparent (browser) |
| Accessibility (#13, #14) | axe finds no WCAG 2.2 A/AA violation on any page at phone or desktop size; the first Tab reaches the skip link (browser) |
| Third-party requests, CSP violations (#15, #16) | no console error or warning, CSP violation or request to another origin on any page (browser) |
| Chinese lines that split a word (「生 / 成」), open on one character and a comma (「授，」) or end on two or three (「解法。」) | in `lib/word-breaks.ts`, for any text: no break inside the site's names, figures or terms, before closing or after opening punctuation, or within two characters of the next one, and at least four characters stay on the last line; on every page at 21 widths from 320px to 1920px, with every fold open and under every tab, each line starts where those rules allow, no text ends on three characters or fewer (titles broken at their space on purpose aside), and none runs past its block (browser) |
| A short intro broken inside a phrase | the About lead keeps each of its phrases on one line at every width, on four lines at most and on two even ones from 1366px (browser) |
| A loading skeleton laid out unlike its page | With JavaScript off, the server's skeleton stays visible. Fourteen parts of the homepage, including the mobile bar, sidebar, main column and About, match the page within 0.5px in nine window sizes from 320 × 640 to 1920 × 1080. Each detail page has its own bar, column and colours (browser) |
| A link opening the next page part way down, or its skeleton (a fallback with a client component in it) | with each page's data held back, as on a slow network, links from well down the homepage to every detail page and back, to the top and to 聯絡我, first show that page's own skeleton, at its top, then the page at its top or at the section, on phone and desktop (browser) |
| With reduced motion, a frame at the old size after a breakpoint (every transition cut to 0.01ms) | a new size of the homepage's right column is there at once; the About lead is read right after each resize (browser) |
| The section nav running through every section after a click, two rows looking current at once | a click moves the highlight once, from the old section to the clicked one, with smooth scrolling, on the homepage's sidebar and a detail page's bar, and the reader's next scroll gives it back to the reading line (browser); a scroll has arrived where its link lands or the page ends (model); a sidebar row changes whole and goes out no slower than the next lights up (browser) |
| Contact address wrapping (#13) | the address stays on one line at every width from 360px (browser) |
| Skill chips jumping (#14) | tapping a skill moves no chip and brings every matching work into view (browser) |
| Harvestable contact address (#15) | no page's HTML contains an email address or `mailto:` (content) |
| Figures drifting between pages and the diagram (cb9edfd, 9646ff2, 12e6826) | every metric value on any page or diagram is one of the recorded results; every relative gain is the rounded ratio of the figures it compares; every percentage-point gain is a difference of two figures on the page (content) |
| Claims contradicting the source documents (a12b194, cb9edfd) | ICCCM is never called a publication; Google Data Analytics is never credited with R; the society is spelled 台灣作業研究學會 (content and data) |
| Removed pages, files and anchors (12e6826, 26edd7f, #15) | every link on every page reaches a page or file, and every `#fragment` names an element on it (content and data) |
| Timeline order and dates (26edd7f, 24b1b87, #23) | newest first, filter counts equal to the entries and 全部 = 工作與研究 + 教學與分享, every date a real month, every range running forwards (content and data) |
| Skill matrix (9d7a472, cb9edfd) | every listed skill highlights a work, every work's skills are listed, keys and ids are unique (data) |
| Skill selected on load (#23) | the default skill is in the server-rendered page, loading never scrolls the page, and the Esc that closes a drawer or viewer keeps it (browser); `defaultSkill` is listed on one card and highlights a work (data) |
| Links into another page's section landing at the top (#23) | a link to another page's section lands on it, followed or opened directly, also after the skip link, and Back after reading down returns to the same place (browser) |
| A stale hash after scrolling | After a click on Certificates, scrolling on desktop and phone updates the homepage hash and preserves the query, scroll position and history length. Back from a detail page restores the reader's place within Experience. Focusing and opening a link by keyboard still works with a 700 ms delay on the next page (browser) |
| Back-to-top crowding the end of a page (#23) | at the end of the homepage it keeps 24px from every footer link and line of text (from 1024px, where the sidebar replaces the footer, from those of the Contact section and the sidebar), and at the end of a detail page from the Next step panel and its links, 320–1440px (browser) |
| Zoom badge covering diagram labels (#23) | the LLaMA diagram's zoom badge covers none of its SVG text from 375px to 1440px, on both pages that show it (browser) |
| A bright panorama unreadable on a dark card (#23) | the n8n card shows four stages on a dark card with no picture, and its viewer zooms to a source at least 1920px wide; at fit the whole panorama shows in its frame, which keeps the white page off the dark dialog (browser) |
| Certificate rows out of line, personal details on a card (#23) | metric boxes, dates, tags and links start and end at the same height in each row (768–1440px, two cards to a row; 1024px included, where the cards beside the homepage's sidebar are narrowest, titles wrap most and tags have the least room); the TOEIC card loads only its score-panel thumbnail (browser) |
| Personal details in the TOEIC viewer and PDF | the viewer shows the redacted report, and the full one is never requested or named in the page; in the viewer's image and in the file its 開啟原檔 opens (the PDF), the photo, birth date, registration number and QR codes are each one flat colour (browser) |
| An n8n workflow count disagreeing with its panorama | every n8n workflow count on any page, in its text, meta description, share cards, alt or aria text, is the panorama's 52, and at least one page states it (content) |
| An uneven Honors row | from 768px to 1440px the Honors & awards cards that share a row (the two below the full-width honour student card) end on one line, the course-honors card with a static note in place of 查看證明 that is no link (browser) |
| One thing by several names (看證明 and 查看, 看案例 and 看案例研究) | every card on the homepage says what it opens in one of eleven labels, and an `aria-label` starts with the words shown (browser) |
| Hero figures wrapping (#23) | every Selected Proof figure, e.g. 30 → 2 分鐘, stays on one line from 320px to 1440px (browser) |
| A hero headline or action that wraps, a role named two ways | the AI Engineer headline and both hero actions shown at each width (瀏覽精選專案 below 1024px, Resume from 1024px, and 與我聯繫) keep to one line from 320px to 1440px (browser); the homepage's headline, title and JSON-LD `jobTitle` say AI Engineer, every page's header agrees, no page says NLP / LLM AI Engineer, and no page renders a system emoji (content) |
| A long Work & activities list | under 全部 the four newest entries show, the internship and the 國科會 role among them, and the rest stay in the page, hidden behind 展開其餘 3 項教學與活動經歷（共 7 項）, with nothing but teaching and activities among them (content); that button opens and folds the one list and, folded, stays in view, and a group filter shows its whole group, at phone and desktop size (browser) |
| Back to a folded timeline | Back after following a link in an entry past the first four, opened by the list's button or by 教學與分享, returns to the same place with that entry in view; a reload shows the default four (browser) |
| Certificate sheets glaring on the dark page | at rest every sheet is dimmed (brightness at most 0.95); hovering its card, or focusing its button with the keyboard, restores its own colours, over 150–200ms; the viewer's image is never filtered (browser) |
| A certificate or award with a magnifier, a 查看 and an image to click, all at once | every image that opens in the viewer has exactly one cue at rest, on every page at 375, 768 and 1440px; hovering or keyboard-focusing a certificate or award shows its magnifier and hovering grows its image by at most 5% (browser) |
| Uneven spacing around a certificate | A certificate or award leaves at most 20% of its frame's width empty at the sides. Opposite margins match on the homepage and /conference, and the homepage sheets keep a 22∶17 ratio (browser) |
| An award card that opens nothing but looks as if it did | in Honors & awards the cards that open a page change under the pointer and end in an arrow; the one that states a fact does neither (browser) |
| A résumé button named two ways, with and without its arrow | every page's bar, menu drawer and closing panel, and the homepage's sidebar, say Resume with the ↗ arrow, which cuts nothing off the name beside it at 320px (browser) |
| Half-width brackets beside Chinese | none on any page, in its descriptions, alt or aria text, or in its diagrams (content) |
| A diagram label with one word on its own line | the LLaMA diagram names Amazon · Walmart · eBay in one line of text (content) |
| Certificate tags on two lines | every card's tags stay on one line from 640px to 1920px (browser) |
| An uneven More research & projects row | every card below the featured one has one ruled note, and the cards sharing a row end within one line (24px) of each other above their links, 640px to 1920px (browser) |
| Interleaved interactions (#13, #23, #26) | `interactions.e2e.mjs` generates sequences of skill, reset, Esc, group and fold actions and checks both sections against an independent model after every action. A real pointer drag at maximum zoom must pan without toggling zoom. Reset, Escape and reopening recover the original view. |
| Missing images and hydration errors (#13–16, #23–25) | `pages.e2e.mjs` decodes even below-fold images on every route at 375 and 1440px, checks alternatives including decorative marks, overflow and the console's errors and warnings. Set `CAPTURE_DIR` outside the checkout for full-page PNGs. |
| External destination drift (#3, #11, #23) | Rendered off-site links use HTTPS without credentials, profile and verification URLs include a path and JSON-LD profiles appear on the site. These deterministic checks do not depend on third-party uptime. |
| Header, logo, favicon or closing panel drifting apart between pages (74a713f, 1e75448, 73ebd39) | the same parts with the same size, type, colours, edges and spacing on every page, in the bar, the sidebar, the drawer and the closing panel; every page names the same icons, they load, and the tab shows the logo's mark (browser) |
| Focus, Escape and scroll lock fixed one dialog at a time (1078a33, bec19f1) | every viewer and the menu drawer, opened and closed every way in generated orders, at once or once loaded, give back focus, scrolling and place; an Escape that ends an input method's composition closes and clears nothing (browser) |
| The back-to-top button floating over the open menu | from the end of any page, no control behind an open drawer or viewer can be clicked, phone and desktop (browser) |
| Icon buttons without a name, focus lost or hidden behind the fixed bar (1078a33, bec19f1, ad09ebe) | every control that shows only an icon has an `aria-label`, and Tab reaches every control down the page and back up, in sight and with the same ring whole around it, at rest and with the drawer, a viewer or a notice open (browser) |
| A renamed page or file leaving a dead link (12e6826, b46c7a0), pages naming each other differently (ad09ebe) | links are typed from the `app` folder and one list of files and sites; every page is described once, leads on to two others and can be reached from another; no address is written out anywhere else (types and data) |
| A skill marking no work or not all of them, or a selection with no way out (9d7a472, #14, #23) | for any matrix and any order of clicks, keys and mouse moves, what is selected, counted and marked agrees and one press clears it (model); the page agrees with the data after every step (browser) |
| Two items of a nav looking current (73ebd39) | under any mix of clicks and scrolling never two marked, and at rest one look per state (browser) |
| An empty window after a link was pressed while its page was still being fetched ahead | on a phone, links of every page pressed 100 to 300 ms after they come into view bring their page (browser) |
| Back changing the address and not the page, after a link within the page | after every link within every page, on to another page and Back, the page that the address names is there; also two steps back, past a link pressed before the scripts came (browser) |
| 重新嘗試 on the error page not asking for the page again, after Next.js had renamed what it calls | on a page whose script fails once, the button fetches the page again and shows it (browser) |
| Content moving as it loads (#13, #23) | layout shift stays below 0.001 while a page streams in over a slow connection and is read to its end; every image has its room before it arrives; below 0.1 when the fonts come last, at four widths (browser) |
| Images asked for late, larger than they are drawn, or kept as files far larger than they need be (bec19f1) | the photo that is the largest thing on a first screen is requested with high priority, and those far below only when the reader comes near; every image of every page is requested at about the width it is drawn at, in 21 combinations of window and screen (browser); no image in `app/` takes more than half a byte a pixel (files) |
| A first screen that waits for the whole page (bec19f1) | with the scripts held back, only the first screen is laid out when it is painted; the rest follows with nothing moving and ends at the same height as after a reload; a key, a click, the wheel or assistive technology gets the whole page at once (browser) |
| Decoration that keeps the page busy | keyframes change only transforms and opacity, no transition lays the page out (styles); at rest a page draws at most 16 frames in 800 ms, nothing that moves has a mask or filter around it, behind an open dialog nothing moves, and with reduced motion nothing animates (browser) |
| Movement that "reduce motion" does not stop | with it, no element of any page changes its transform when everything is hovered and pressed at once (browser); without it the same check finds dozens that do |

## Do the properties catch the old bugs?

Each historical bug was put back into the code and the suites were run against it
(mutation testing; the full list is in the pull request that added this file).

- **Pure logic and data:** 27 of 27 mutants fail at least one property. These include the
  pre-fix probe decoding and CSP nonce handling, the old external-link check, the
  code-unit arrow split, the hero highlight, both earlier back-to-top versions, the old phone
  viewer and the content mistakes from a12b194.
- **Rendered content:** 11 of 11 mutants fail. These are the a12b194 wording, a drifted
  diagram figure, wrong derived gains, the removed resume file, the renamed
  `#student-association` anchor, an out-of-order timeline and a leaked address.
- **Browser:** the browser properties failed on the code as it was before this suite was added.
  They found 166 text runs below the size floor, doubled anchor offsets, a wrapping contact
  address, chips shifting on tap and an invalid `dl`, all regressions of #13 and #14. All of
  them are fixed.
- **#23:** with `ScrollToHash` disabled, the test for links into another page's section fails
  on five of its nine cases: every way back to a homepage section and the detail pages'
  聯絡我 land on the top of the homepage.
- **Shared parts, state machines, shift and motion:** each test fails on the build before the fixes it
  came with, or on a copy with faults put in: a second marked nav item, a logo and a header button that
  look different on one page, another tab icon, buttons without their names, cards without a focus ring,
  an image without a source, and the reduced-motion rules taken out.

## Local fonts

Geist, Geist Mono and Noto Sans TC are in `app/fonts`, cut to the characters, weights (400 to 700)
and OpenType features the site uses, so the build asks the network for none. If `font.test.ts` fails
after a new character or weight, use Python 3 with `fonttools==4.61.1` and `brotli==1.2.1`, run
`python3 scripts/subset-font.py` and commit the fonts together with `characters.txt`. It reads the two
Geist fonts from the locked Fontsource packages (so run `npm ci` first), downloads Noto Sans TC and
checks its digest; from the same text it writes the same files. See `app/fonts/OFL.txt` for the license.
A character the upstream font lacks would come from the system's fonts, different on each:
`pages.e2e.mjs` fails on one, and an icon takes its place.
