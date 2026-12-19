# Invariants

The rules the site relies on, made explicit. Each is either **proved** (by construction, types or
a short deductive argument, usually also exercised by a property test) or was **refuted**: a
counterexample turned into a failing test, and the code was fixed until the test passed. Test names
refer to `tests/` (see [TESTING.md](TESTING.md)).

## Requests (proxy.ts, lib/security.ts)

| # | Invariant | Status |
| --- | --- | --- |
| R1 | Every request gets exactly one outcome: passed to Next.js (200) or answered by the proxy with 204, 403, 404, 405 or 429; every refusal is `no-store` | Proved: the proxy is a decision list ending in `NextResponse.next()`. Property: *every request gets exactly one outcome* |
| R2 | Internal Next.js headers, then scanner user agents, are refused before any other rule, on every path and method | Proved by statement order; property over method × path × header |
| R3 | Probe paths and `/api` never reach Next.js and are never indexed | Property: *probe paths and API paths never reach Next.js* |
| R4 | Only GET and HEAD reach Next.js | **Refuted, fixed.** `OPTIONS` was passed through: pages answered 400 and public files **500**, while the proxy's 405s advertised `Allow: GET, HEAD, OPTIONS`. The proxy now answers OPTIONS with 204 and `Allow`. Properties: *only GET and HEAD reach Next.js*, *a 405 lists the allowed methods…*; end to end: *no method on any path makes the server fail* |
| R5 | Every page response carries a CSP whose nonce is the one the page renders with, fresh per request | Proved: one `nonce` value goes into the request header and the CSP; `randomUUID` gives 122 random bits, so q requests repeat a nonce with probability ≤ q²/2¹²³. Property: *a page request carries a fresh nonce…*; browser: *no CSP violations* |
| R6 | No nonce value can add, remove or weaken a CSP directive | Proved: the nonce is filtered to the base64 alphabet `[A-Za-z0-9+/_=-]`, which has no `'`, `;`, `,` or whitespace, so it cannot end the source expression or the directive. The proxy's own nonce is base64 already, so the filter is the identity on it. (Phase 1 counterexample, fixed.) |
| R7 | Percent-encoding never hides a probe path | Proved: every run of valid escapes is decoded, and for invalid UTF-8 the ASCII escapes still are, and every probe token is ASCII. (Phase 1 counterexample, fixed.) |
| R8 | The client IP is `unknown` or 1–64 characters of `[A-Za-z0-9.:_-]` | Proved by construction (filter, cap, non-empty check); property |

## Rate limiter

| # | Invariant | Status |
| --- | --- | --- |
| L1 | The limiter never holds more than `maxEntries` clients | Proved: a client is inserted only after eviction has brought the size below `maxEntries`. Property: *memory stays within capacity* |
| L2 | Entries are in `resetAt` order, so the expired entries are always a prefix and eviction, which takes clients from the front, removes exactly the expired ones | Proved on a monotonic clock, by induction: an insertion appends `now + windowMs`, which is ≥ every stored `resetAt = t + windowMs` because t ≤ now; deletions keep the order of the rest; counting does not change `resetAt`. A sorted sequence's entries with `resetAt ≤ now` form a prefix. The model-based property checks the implementation against a specification that drops *all* expired entries |
| L3 | A window lasts exactly `windowMs` of elapsed time | **Refuted, fixed.** Windows were measured with `Date.now()`, so setting the system clock back kept a blocked client blocked for that much longer, and L2's proof needed a clock that never goes backwards. The limiter now reads `performance.timeOrigin + performance.now()`, which is monotonic and still close to Unix time for `X-RateLimit-Reset`. Test: *a rate-limit window lasts windowMs of elapsed time, even if the wall clock is set back* |
| L4 | A reader is never refused: skimming every page and coming back to some within seconds stays within budget | **Refuted, fixed.** Skimming the 9 pages in 10–15 seconds, a desktop reader was refused 3 of the pages they opened and a phone reader 11 requests (429). Images and the client router's requests (70–80 in that skim) counted against the 120-a-minute page budget. Images now skip the proxy: they are cached, come in a bounded set of variants and need no CSP. Router requests (navigations and prefetches) have their own budget of 600 a minute. Next.js strips its router headers before the proxy runs, so they are recognised by `next-url`, the one it keeps. Properties: *the client router's requests never use up a reader's page budget*, *images are served without the proxy*; browser: *a reader skimming every page… is never refused* |
| L5 | One client is served exactly its budget per window, then gets `Retry-After` of 1–60 s and `Remaining: 0` | Property: *one client is served exactly its page budget per window…* |
| L6 | `check()` is atomic | Proved: it is synchronous, and JavaScript runs each call to completion, so no two requests interleave inside it |
| L7 | `check()` costs O(1) amortized, however many clients are tracked | **Refuted, fixed.** Eviction iterated the Map from its start, and V8 steps over every slot deleted since it last compacted the table, so once the table was full (10,000 clients, as in a flood from many or spoofed addresses) every new client cost O(n): 12 µs a check at the proxy's 10,000 clients and 133 µs at 100,000, against 0.4 µs now at any size. The clients are now also linked from oldest to newest; each is linked and unlinked once, so a check is O(1) amortized. Eviction is unchanged: the list holds the Map's clients in the Map's order (a differential test against the previous implementation agrees on 5,000 request sequences, clocks that go backwards included). Test: *RateLimiter.check costs the same with 1,000 or 50,000 clients tracked*; benchmark in [PERFORMANCE.md](PERFORMANCE.md) |

## Navigation and interaction (lib/ui.ts and the components using it)

| # | Invariant | Status |
| --- | --- | --- |
| N1 | The highlighted section is the one under the reading line: none above the first section, the last at the end of the page | Property over random layouts |
| N2 | Scrolling down never moves the highlight back | Proved: tops are `start − scrollY`, so as `scrollY` grows each top shrinks and the set of sections past the line only grows. The end-of-page condition is upward closed too and yields the largest index. Property and browser test |
| N3 | The inline nav and the drawer always highlight the same section | **Refuted, fixed.** The inline nav picked the section with the largest IntersectionObserver ratio in a band. Across the 9 pages it disagreed with the reading line at 55 of 963 scroll positions: it highlighted *Projects* while the reader was still on the hero, and it jumped ahead to short sections or lagged behind long ones. Both navs now use the same rule (`findActiveSection`), and so does the homepage's sidebar nav from lg (`app/use-active-section.ts`: IntersectionObserver only says when to look again, at the reading line and the page's end, and the rule decides). Browser test: *section nav: highlights the section under the reading line…*, now 0 of 963 |
| N4 | Back-to-top is hidden on the first screen and while reading down, shown when scrolling up (also in many small steps) or at the end, and stable under jitter | Properties, plus a model of scroll intent kept by the test itself |
| N5 | The reading-progress bar stays within [0, 1] | **Refuted, fixed.** iOS reports a negative `scrollY` while the page bounces, which drew a mirrored bar. It is now clamped. Property: *the reading-progress bar stays within [0, 1]…* |
| N6 | The viewer's index stays in `[0, n)` and moving resets zoom and pan | Proved: from `i ∈ [0, n)` and `d ∈ {−1, 1}`, `(i + d + n) mod n ∈ [0, n)`; `moveTo` sets zoom to the opening value and clears the pan |
| N7 | Zoom stays within [1, 6]; it opens within [1, 3], filling the height for wide images on phones; at fit the whole image and its frame are visible | Proved: every write goes through `clampZoom`, sets 1, or sets the opening zoom or 2 (both ≤ 3). The frame (padding and border) lies inside the width the viewer sets, and `fitWidth` and `openingZoom` take it as `inset`. Properties; browser test: at fit every viewer's framed image stays inside the stage without scrolling |
| N8 | The open drawer locks page scroll and traps focus; closing it releases the lock and returns focus | Proved: the lock is set in an effect whose cleanup, which runs on close and on unmount, restores it. Browser test for the focus trap |
| N9 | Filters show a stable subsequence of the list, and their counts equal what they show. Under 全部 the timeline shows the first four entries and keeps the rest in the page; a group filter shows its whole group | Proved: `filter` keeps relative order; one list renders every filtered entry, `hidden` from index `shownCount` on, so the shown prefix plus the hidden suffix is the filtered list, and `shownCount` is the whole list unless the view is 全部 and folded. Content test checks the rendered counts and the four shown; browser test: *Work & activities: 全部 shows the four newest entries…* |
| N10 | At most one copy-feedback timer is pending, and none outlives the component | Proved: the timer is cleared before a new one is set and in the unmount cleanup |
| N11 | A link to another page's section lands on that section, without overriding a position the browser or the reader already reached | **Refuted, fixed (#23).** Every page streams in behind `app/loading.tsx`. After a client-side navigation Next.js looked for the id while only the skeleton was on screen, scrolled to the top and dropped the hash; on a full load the browser could meet the id inside the hidden streamed markup and give up. Every detail page's way back (`/#projects`, `/#experience`, `/#student-association`) and its 聯絡我 (`/#contact`) landed on the top of the homepage. `ScrollToHash` now lands the page once its content is in, only while it is still at the top and never after a `popstate`. Browser tests: *a link to a section of another page lands on that section…*, *Back after reading down the homepage returns to the same place…* |
| N12 | At the end of a page the back-to-top button stays at least 24px from content | **Refuted, fixed (#23).** On detail pages it overlapped the closing panel by 8px at 768–1280px and sat 4px from it on phones; on the homepage it was 12px from the footer links on phones. Both now end with `pb-21` / `md:pb-24`; from lg, where the homepage has no footer, its Contact section ends with `md:pb-24` too. Browser tests: *at the end of the homepage…*, *at the end of a detail page…* |
| N13 | Back to the homepage shows the timeline as the reader left it, so the entry they followed is where it was | **Refuted, fixed.** Once the timeline folded, following a link in an entry past the first four (資料庫設計 助教's 看照片, the student association's 看社團紀錄) and coming Back remounted the timeline folded: the browser restored the scroll position, but the entry was hidden and other content sat there. The view (filter and 展開全部) is kept in document-local module memory and read when the timeline mounts again in the same document, as after a client-side Back; a full load or reload renders the server's default view, so hydration always matches. Browser test: *Back after reading down the homepage returns to the same place…, with the timeline as the reader left it*; with the stored view ignored it fails in all four of its cases |

## Content and metadata

| # | Invariant | Status |
| --- | --- | --- |
| C1 | Every page's title, description, canonical URL and share card describe that page | **Refuted, fixed.** No page had a canonical URL. Every subpage inherited the homepage's Open Graph and Twitter title, description and URL, because Next.js replaces nested metadata as a whole. Sharing a case study therefore previewed and canonicalized as the homepage. All pages now use `pageMetadata()`. Content test: *every page's title, description, canonical URL and share card describe that page* |
| C2 | The sitemap lists every page exactly once; every page is reachable from the homepage | Properties (data and rendered) |
| C3 | Figures, derived gains, claims, links, anchors, the timeline and the skill matrix stay consistent | Phase 1 properties (see TESTING.md); exhaustive over the finite data |
| C4 | No page's HTML contains an email address | Content property; the address is assembled only in the browser |
| C5 | The TOEIC report shows no photo, date of birth, registration number or QR code, on its card, in the viewer or in its PDF | **Refuted, fixed.** #23 cropped only the card: the viewer and the PDF showed the whole report, and the full image's URL was in the homepage's payload, so it could be fetched without opening the viewer. Both now use one redacted page, with those four covered in the paper's colour (the name stays: the site shows it anyway), and the original image is gone from the repository. Browser tests: *certificates: the TOEIC card loads only its score-panel thumbnail; the viewer shows the redacted report…*, *certificates: the TOEIC report in the viewer and the file its 開啟原檔 opens have…covered* |
| C6 | Every n8n workflow count on the site is the one the panorama on /marketing-automation shows: 52 active | **Refuted, fixed.** The panorama reads 88 個未封存流程 · 52 啟用 · 36 停用, but seven places said 51 (the résumé's figure): the case study's description and section title, the internship description and metric, the Skills card, the projects card and the subpage footer. All say 52; the résumé PDF still says 51. Content test: *every n8n workflow count on any page, in text, description or alt text, is the panorama's 52* |

## Known limits (documented, not changed)

- `next start` answers any method other than GET and HEAD on `/_next/static/*` with a 500. That
  is a framework bug on a path the proxy deliberately skips. In production the CDN serves
  these files.
- Limits are per server instance, held in memory: with several instances the effective limit
  is the per-instance limit times the instance count. The client IP is the first
  `X-Forwarded-For` hop, which is trustworthy only behind a proxy that sets it (Vercel does).
- A client can send `next-url` to use the router budget (600 a minute) instead of the page budget
  (120 a minute). It is still bounded.
- With 10,000 clients tracked at once, the oldest is forgotten and starts a fresh window. This
  fails open by design, so spoofed IPs cannot lock out real visitors.
- Opened directly, a link to a section (e.g. `/#projects`) can show the top of the page for about
  half a second before moving to the section: React reveals the streamed content after the
  browser's own fragment scroll has given up, so `ScrollToHash` moves the page after hydration.
- Back to an entry whose URL names a section, left at the very top of the page, returns to that
  section rather than the top: Chrome scrolls to the fragment when the saved position is the top.
  This happens with the section nav alone (it writes `#id` into the URL) and does not involve
  `ScrollToHash`.
- Privacy: the unredacted TOEIC report, image and PDF, is still in this public repository's git
  history (C5 removed it only from the current files). Purging it needs a history rewrite and a
  force-push, which is the author's call.
- Content: the LLaMA case study quotes 78,113 training records but a split of 62,490 training
  and 15,622 test records, which sums to 78,112. The source thesis is not in the repository, so
  the figures are unchanged and flagged for the author.

## Interaction and rendering checks

TypeScript runs in strict mode. The following checks complement the historical properties in TESTING.md.

| Rule | Enforcement and counterexamples |
| --- | --- |
| A skill is either the server default or a reader choice (including cleared). Selecting, clearing or pressing Escape cannot alter the timeline. | The Selection union and generated keyboard sequences in interactions.e2e.mjs check pressed chips, group, list size and toggle visibility. Dialog Escape is covered separately by browser.e2e.mjs. |
| Only All can expand. Switching folds, selecting the same group preserves its state, and Back works even with storage denied. | TimelineView and nextView, timeline.property.test.ts, browser Back and reload tests. Blocked storage previously lost expansion. Only client effects now remember the view for this document. |
| Copy results belong to the latest mounted attempt. The button resets after 1.8 s and default notifications expire after 2.8 s or can be dismissed. | A deferred clipboard mock showed that a late rejection overwrote success. An attempt counter discards stale completions. A pending retry also used to cancel the previous reset indefinitely. |
| An invalid fragment behaves like a missing target. | A truncated UTF-8 escape threw URIError during hydration and replaced the page. ScrollToHash now ignores invalid escapes. |
| The viewer pans within native scroll bounds, drag release does not zoom, fit clears pan, and Esc restores the trigger. Reopening starts fresh. | Generated geometry in ui.property.test.ts plus mouse, keyboard, focus and phone tests. |
| Every sitemap page fits at 375 and 1440, all images decode, decorative empty alternatives have context, and hydration emits no errors. | pages.e2e.mjs and browser.e2e.mjs. The latter runs axe WCAG A/AA including automated contrast checks. Complex gradients can require manual review. |
| Reduced motion suppresses animated transitions. Skill, timeline and copy controls show keyboard focus. | Computed timings and focus styles in interactions.e2e.mjs, plus skip link and modal Tab tests. |
| All shared result bars have finite, in-range inputs. Counts come from the collections they describe. Every rank names exactly one evidence group and a project has one paper or scope note. | project-facts.ts and llama-awards.ts supply shared values. The content property suite independently checks the panorama arithmetic, growth, ranks, date ranges and bounded ratios. TypeScript checks evidence keys, mutually exclusive notes and featured stats. Rendered content and browser checks cover counts and gains. |
| The first viewer download can be cancelled. The trigger regains focus, the skill stays selected, and completion cannot reopen a closed viewer. | interactions.e2e.mjs holds the script request pending, presses Escape, releases the script, then reopens. Suspense mounts the shared dialog behavior during download. |
| All non-ASCII characters in app TypeScript are inputs to the font subset. | font.test.ts checks the subset manifest. The source font supports 784 of these 787 input characters. The two circular arrows and the magnifier in comments retain the original fallback behavior. |
