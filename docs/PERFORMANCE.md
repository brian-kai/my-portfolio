# Performance

Three studies, the newest first: the key pages in December 2026, loading and interaction since
`bec19f1`, and the server and proxy.

## The key pages, December 2026

*Before* is `1dd9a60`. Both are production builds under `next start` on one machine (4 shared vCPU,
Linux, Node 22.24.0, Next 16.2.6, Chromium 159), loaded in turns. Every figure is a median. These are lab
results: they do not include Vercel's network, and field INP needs real visitors.

### What a first visit downloads, and how soon it shows

`bench/browser.mjs --vitals`, nine loads of each page per build. The slow phone (`--phone`) is 412px
wide with a processor a quarter as fast, on slow 4G, slowed down for real and not in a model.

| | `/` | `/conference` | `/llama-marketing-system` |
| --- | ---: | ---: | ---: |
| **Download on a desktop, KiB** | 596.5 → **528.1** | 624.5 → **567.5** | 536.5 → **482.1** |
| JavaScript | 181.3 → 176.3 | 170.3 → 165.5 | 171.7 → 167.7 |
| CSS | 19.8 → 20.7 | 19.8 → 20.7 | 19.8 → 20.7 |
| Fonts | 281.7 → 232.9 | 281.7 → 232.9 | 281.7 → 232.9 |
| Images until the page is idle | 26.3 → 11.1 | 96.7 → 96.6 | 3.1 → 3.2 |
| All images, down to the end of the page | 108.1 → 93.2 | 234.5 → 224.0 | 3.1 → 3.2 |
| Scripts to go on there from the homepage | – | 15.4 → 0 | 16.8 → 1.8 |
| **Slow phone: LCP, ms** | 1,768 → **1,296** | 1,308 → **1,020** | 1,420 → **988** |
| First contentful paint, ms | 1,640 → 1,264 | 1,308 → 1,020 | 1,420 → 988 |
| Main thread blocked, ms | 570 → 338 | 265 → 206 | 393 → 183 |
| CLS | 0 → 0 | 0.063 → 0 | 0 → 0 |
| INP, ms | 88 → 80 | 96 → 96 | 64 → 64 |
| **Desktop: LCP, ms** | 224 → **168** | 184 → 172 | 164 → 152 |
| CLS | 0 → 0 | 0 → 0 | 0 → 0 |
| INP, ms | 96 → 88 | 96 → 104 | 88 → 88 |

INP is the slowest of a few clicks and keys (a filter or a tab, then the image viewer, open and closed), in steps
of 8 ms and drawn without a graphics card: two steps more or less are noise.

The times are from the build of `5e4cd38`. After it came a component for a bug in Next.js 16.2 (N31): 0.2 KiB,
in the sizes above. Fifteen loads of `/conference` with and without it on the slow phone came out alike (main
thread blocked for 383 and 407 ms, INP 136 ms both times). A second whole series, on that last build and with the
machine a quarter to two thirds slower, showed the same gains: LCP on the slow phone from 2,056 to 1,440, 1,472 to
1,172 and 1,756 to 1,184 ms, and Lighthouse's mobile Performance from 88 to 95, 100 to 99 and 96 to 97.

The upgrade to Next.js 16.5.3, which took that component out again, made the three pages lighter once more: 490.3,
543.0 and 457.6 KiB, of which 167.0, 156.3 and 158.4 KiB are JavaScript. Measured in turns with the build before it,
LCP on the slow phone went from 1,252 to 1,140 ms on `/` and from 948 to 932 ms on `/conference` (five loads of each),
and on a desktop from 152 to 148, 136 to 136 and 124 to 120 ms (three loads).

### Lighthouse

`bench/lighthouse.mjs`, Lighthouse 13.8.0: eighteen audits of the homepage per build, five of the other two,
seven of each on a desktop.

| Mobile | `/` | `/conference` | `/llama-marketing-system` |
| --- | ---: | ---: | ---: |
| Performance | 93 → **99** | 100 → 100 | 99 → 99 |
| Accessibility, Best Practices, SEO | 100 → 100 | 100 → 100 | 100 → 100 |
| LCP, ms | 3,012 → **2,108** | 913 → 912 | 1,063 → 909 |
| CLS | 0 → 0 | 0 → 0 | 0 → 0 |
| Total blocking time, ms | 118 → 89 | 65 → 53 | 113 → 97 |
| Speed Index, ms | 1,213 → 1,208 | 918 → 912 | 1,063 → 911 |
| Bytes, KiB | 618 → 565 | 745 → 690 | 554 → 499 |

On a desktop all four scores were 100 on all three pages and still are. LCP there went from 639 to 352,
259 to 255 and 306 to 254 ms.

Lighthouse works its mobile times out from a fast load, so it sees little of what the slow phone gains. The
homepage's LCP comes out at about 2.1 or 3.1s, depending on whether the portrait makes it into the first
frame: ten of eighteen audits took the slower one before, one does now.

### What made the difference

- **Fonts.** Geist, Geist Mono and Noto Sans TC are cut to the characters, weights and features in use
  (`scripts/subset-font.py`): 49 KiB less on every first visit.
- **Images.** The photo that is the largest thing on a first screen is asked for first, and every `sizes`
  says the width drawn (N26). Six award scans kept as PNG are JPEG now, which cuts the repository's copies from
  24.7 to 5.4 MB and the time of a scan's first resize by up to a quarter.
- **Rendering.** A page lays out its first screen, paints it, and then does the rest in idle time (N27). On
  a slowed phone the homepage's longest task went from 340 to 160 ms. The work in all stays about the same; on a
  desktop `/llama-marketing-system` takes 16 ms more, after it shows.
- **The system diagram.** Its labels were measured twice, the second time as it was first painted: 60 ms on a
  slowed phone as the reader got there, now 5 (N29).
- **Scripts.** The parts that all pages share are one file for all of them (N28). React and Next.js are 143
  of the homepage's 172 KiB, without HTTP headers.
- **At rest and while scrolling (N22).** The homepage did 60 style updates and 120 paints a second for as long as
  it was open, and the system diagram, while in view, half a second of drawing a second. Both now move on the
  compositor. Scrolling the homepage on a desktop takes 0.4 ms of drawing a frame instead of 7.8.
- **Behind a dialog (N30).** For every frame of the status dot's pulse the whole window behind an open certificate
  was blurred again: without a graphics card, 920 ms of drawing a second, and 120 ms to close it. Now 0, and 40.
- **Layout shift (N23).** With the fonts last, text moved by up to 0.20; now by 0.03 at most.

### Tried and left

- **AVIF.** 11% smaller than WebP over 51 images at phone and desktop widths, but the first request for each took
  four times as long, and a page that few people visit often meets an empty cache.
- **The Chinese font without a preload.** On the slow phone something shows 0.3s sooner, but it is the skeleton.
  The page itself comes 0.1s later, its text then changes its font, and Lighthouse has the first paint 60 to
  95 ms later on all three pages.
- **Smaller steps than a section** when laying out the rest: the same blocking time.
- **Shorter HTML.** Class names are 60% of the homepage's markup, but repeat so much that they add only 8 of its
  22 KiB compressed.
- **Inlined CSS** (`experimental.inlineCss`), **the Chinese font in parts, and `content-visibility` for good.** No
  faster, or something moved while scrolling.

### Repeat

```bash
git worktree add --detach ../before 1dd9a60
cp -al node_modules ../before/   # Turbopack refuses a node_modules symlinked from outside the project
(cd ../before && npm run build) && npm run build
pages="--only / --only /conference --only /llama-marketing-system"
node bench/browser.mjs --vitals --against ../before --runs 9 $pages
node bench/browser.mjs --vitals --phone --against ../before --runs 9 $pages
node bench/lighthouse.mjs --against ../before --runs 9 $pages
node bench/lighthouse.mjs --against ../before --preset desktop --runs 7 $pages
```

## Loading and interaction since `bec19f1`

Production builds served by Next 16.2.6 on loopback, Node 24.22.3, Linux, Chromium 156.
The baseline is the pre-optimization commit `bec19f1`. Google Fonts blocked the original
build in this environment. Both builds use local Geist and Geist Mono. The baseline uses
the full variable Noto Sans TC Fontsource CSS with unicode ranges. The optimized build
preloads a subset of the same variable typeface. Both keep per-request CSP nonces and
server-rendered HTML. The proxy, headers, image quality and original proof files are unchanged.

### Cold desktop navigation

Median of three fresh contexts per route, alternating builds at 1440 × 900. KiB are
Resource Timing transferSize including estimated headers. Total includes the navigation
and resources requested by network idle, including fonts, CSS and automatic prefetches.
Images include the optimized image endpoint and img requests. The benchmark separately
forces all page images to load after measuring initial transfer. The home page's images
are 47.7 KiB in both builds after that step. The n8n viewer itself loads on demand.

| Route | Initial JS KiB | Initial image KiB | Total KiB | LCP ms |
| --- | ---: | ---: | ---: | ---: |
| `/` | 181.6 → 178.5 | 3.1 → 3.1 | 1382.4 → 548.7 | 732 → 632 |
| `/conference` | 172.9 → 169.4 | 487.0 → 253.0 | 1752.5 → 762.9 | 648 → 392 |
| `/database-design-tutoring` | 173.3 → 169.7 | 128.7 → 128.7 | 1383.4 → 628.1 | 720 → 328 |
| `/honor-student` | 173.2 → 169.7 | 69.4 → 58.2 | 1317.9 → 565.3 | 416 → 560 |
| `/icccm` | 172.9 → 169.4 | 113.1 → 113.1 | 1421.9 → 611.3 | 372 → 312 |
| `/intent-qa-system` | 172.9 → 169.4 | 24.7 → 0.0 | 1475.0 → 501.4 | 672 → 336 |
| `/llama-marketing-system` | 174.3 → 170.8 | 3.1 → 3.1 | 1477.6 → 517.0 | 680 → 368 |
| `/marketing-automation` | 172.6 → 169.1 | 108.4 → 108.4 | 1630.3 → 612.4 | 464 → 336 |
| `/student-association` | 173.3 → 169.7 | 219.2 → 219.2 | 1585.1 → 718.5 | 588 → 268 |

The first three /honor-student samples disagreed with an earlier run. An isolated
follow-up with 11 alternating cold loads per build gave median LCP of 660 → 460 ms
and layout time of 188 → 79 ms. Both builds preload the same hero portrait.

Desktop CLS was 0 on all nine pages. Home font transfer fell from 1,075.9 to 281.7 KiB.
Across routes, the sum of median script execution times fell from 795 to 665 ms and layout
plus style recalculation from 1,536 to 716 ms. The initial JS saving is modest because
Next and React remain shared. The viewer module downloads on first use, while a small
cancellable fallback retains focus handling. Gallery cards use native lazy loading instead
of preloading the first sheet of every gallery. Hero photos retain their preloads. The
homepage LCP element was text, so there is no new homepage image preload. Since the homepage's
split layout, About Me opens it, and its portrait is the LCP element at 1440 × 900, 1024 × 768,
768 × 1024 and 375 × 812 (on a 375 × 667 phone the hero text still is), so it is preloaded like
the detail pages' hero photos. The figures above predate that layout.

Line breaks between words and a skeleton per route, December 2026, against `3ad6d78`: the homepage's
first paint went from 1,301 to 1,372 ms (nine alternating cold loads each, 375 × 812, 4 Mbps, CPU
slowed four times). The difference is layout, 474 → 562 ms, for 336 places where a line may break and
a skeleton that lays out the page's own text. Compressed, the homepage's HTML went from 67 to 81 KB
(the skeleton is in it as markup and as data), its scripts stayed at 188 KB, and the skeletons that
links in view fetch ahead added 20 KB after load.

The lab homepage INP estimate from web-vitals fell from 168 to 136 ms for selecting an
experience group, choosing a skill, opening the panorama and pressing Escape. It is a
short scripted sample. Field p75 INP requires real visitor data.

### Mobile Lighthouse

Lighthouse 13.8.0, default mobile simulation, three independent runs on the homepage.
The median Performance score went from 86 to 93 (79/86/91 and 88/94/93). Accessibility,
Best Practices and SEO scored 100 on every run. Median LCP went from 1,379 to 1,096 ms.
Median total blocking time went from 545 to 317 ms and CLS stayed at zero. Timings vary
on shared CPUs. These are local results and do not measure Vercel network latency.

### Repeat

Create the baseline with `git worktree add --detach ../before bec19f1`.
Build both checkouts separately with `npm ci && npm run build`.
Run the current benchmark from the optimized checkout. Set CHROMIUM_PATH for a system
browser or install Playwright Chromium. Use the same executable for Lighthouse.

```bash
node bench/browser.mjs --vitals --against ../before --runs 3 --json /tmp/browser.json
node bench/browser.mjs --vitals --against ../before --only /honor-student --runs 11
npm run start -- -H 127.0.0.1 -p 3180
# From another terminal, repeat per build
for run in 1 2 3; do
  CHROME_PATH="$CHROMIUM_PATH" npx --yes lighthouse@13.8.0 http://127.0.0.1:3180/ \
    --chrome-flags="--headless --disable-dev-shm-usage" \
    --only-categories=performance,accessibility,best-practices,seo \
    --output=json --output-path="/tmp/lighthouse-$run.json"
done
```

The JSON's `js` field measures initial transferred JS. The older `scriptKb` counter uses
response lengths and can include decoded bytes. Only the benchmark injects web-vitals.

## Historical server and proxy study

What the site's critical paths cost, how to measure them again, what was changed, and why pages
cannot get much faster without a decision about the security policy.

**In short.** *Before* is commit 5e3e803, *after* is PR #18.

- **The rate limiter's check during a flood went from O(n) to O(1).** It is 32x faster at the
  proxy's 10,000 tracked clients and 327x faster at 100,000.
- **The proxy itself is faster where it evicts.** It answers a flood of new clients 2.1x faster
  and scanner probes 2.4x faster.
- **Pages cost what they did.** Server CPU is at 1.01–1.07x, and the browser's work at
  1.01–1.05x.
- **A 100x speedup of pages is not reachable here.** With a fresh nonce in every page, the site's
  own code can win at most 1.06x. Even a server that does nothing but send the finished page with
  a new nonce reaches only 86–103x. The proof is at the end.

## Reproducing the numbers

```bash
npm run build
npm run bench          # HTTP: every critical path on `next start`, plus the bare-server floor
npm run bench:gate     # in-process: proxy(), the security helpers and the rate limiter
npm run bench:browser  # Chromium: page loads (needs Playwright, like the browser e2e suite)
```

Each script takes `--root <dir>` to measure another checkout, such as the commit before this work.
`bench/browser.mjs --against <dir>` loads the pages of both checkouts in alternation:

```bash
git worktree add ../before 5e3e803
cp -al node_modules ../before/   # Turbopack refuses a node_modules symlinked from outside the project
(cd ../before && npm run build)
node bench/http.mjs --root ../before
node bench/browser.mjs --against ../before --runs 9
```

The machine is a shared cloud VM: 4 vCPU Intel Xeon at 2.1 GHz and 15 GiB of memory, running
Linux, Node 22.23.5 and Next.js 16.2.6. The same code can measure a fifth or more apart between
runs. Two rows below show this, because they run identical code on both sides: the static file in
the HTTP table and the reference row in the gate table. So before and after were always measured
in alternation, never in separate sessions, and every figure is a median.

### HTTP: what a request costs the server

`npm run bench` drives `next start` with 8 keep-alive connections: 2 s of warm-up, then 10 s
measured, with every request from a new client address. Each side ran three times, alternating;
the figures are medians.

*CPU ms/request* is the server process's own CPU time (user + system) divided by the requests it
served. Of these measures, it is the least disturbed by the load generator sharing the machine.

| Path | CPU ms/request, before → after | Speedup | Requests/s, before → after | p50 latency (ms), before → after |
| --- | ---: | ---: | ---: | ---: |
| Home page (rendered per request) | 18.88 → 18.16 | 1.04x | 62 → 62 | 129.0 → 118.1 |
| Detail page, `/llama-marketing-system` | 13.67 → 12.80 | 1.07x | 87 → 94 | 89.4 → 83.2 |
| Unknown page (404) | 7.38 → 7.29 | 1.01x | 162 → 163 | 46.9 → 47.6 |
| Client navigation (RSC payload) | 5.14 → 4.94 | 1.04x | 224 → 232 | 33.7 → 31.6 |
| `robots.txt` (prerendered) | 1.53 → 1.51 | 1.01x | 730 → 741 | 9.8 → 9.6 |
| Scanner probe (the proxy answers 403) | 0.82 → 0.89 | 0.93x | 1,362 → 1,268 | 5.2 → 5.5 |
| JavaScript chunk (static file, no proxy) | 0.37 → 0.41 | 0.89x | 3,237 → 2,839 | 2.3 → 2.5 |

Pages cost what they did, as expected. The work on the server was in the request gate, which is
a few microseconds of each request (next table), and the render cannot get much faster (see the
limit below). Differences under about 10% are noise here: the static file is served without the
proxy and no change touched it, yet its runs spread from 0.33 to 0.42 ms on both sides.

### The request gate, in process

`npm run bench:gate` times `proxy()` and the helpers it calls, each over fresh inputs in one
process: seven timed passes after a warm-up, median per call. There were three pairs of runs
(before, then after). The table gives the medians, and the range of the speedup over the three
pairs.

| Operation | Before (ns/call) | After (ns/call) | Speedup | Range |
| --- | ---: | ---: | ---: | ---: |
| `RateLimiter.check`: new client, full table (10,000) | 23,419 | 666 | **35x** | 34–40x |
| `proxy()`: page request, new client (a flood) | 53,402 | 25,738 | **2.07x** | 1.58–2.21x |
| `proxy()`: client-router request | 51,494 | 28,329 | **1.82x** | 1.34–1.99x |
| `proxy()`: scanner probe | 43,962 | 18,089 | **2.43x** | 2.22–2.43x |
| `proxy()`: page request, returning client | 24,704 | 25,926 | 0.95x | 0.82–1.07x |
| `proxy()`: blocked user agent | 14,528 | 15,252 | 0.95x | 0.86–1.16x |
| `isBlockedProbePath` (benign and probe paths) | 568 | 333 | 1.70x | 1.20–2.01x |
| `isSafeHref` (mixed hrefs) | 686 | 453 | 1.51x | 0.88–1.58x |
| `isBlockedUserAgent` (browser user agent) | 273 | 287 | 0.95x | 0.92–1.24x |
| `getClientIp` | 599 | 556 | 1.08x | 1.08–1.25x |
| `buildContentSecurityPolicy` | 951 | 771 | 1.23x | 0.95–1.23x |
| Reference, identical code: `new NextRequest` | 14,384 | 11,103 | 1.30x | 1.26–1.52x |

The last row runs the same code on both sides. Process state alone (heap, JIT, the machine) moved
it by up to 1.5x, so only the gains well beyond that count:

- **The gains that count.** They are the limiter, and the proxy requests that make it evict:
  floods of new clients, client-router requests and probes, all of which fill a 10,000-client
  table in this benchmark.
- **Returning clients and blocked user agents are unchanged.** They run the same code as before,
  apart from how the refusal is built. Both proxies were then loaded into one process and timed
  in alternation (21 to 61 rounds). Those comparisons put them at 0.90–1.20x. The refusal helper
  costs the same as the inline response it replaced, when the two are timed alternately in one
  process.
- **No gain is claimed for the helpers.** Their changes are within the same noise.

### The rate limiter in a flood

This is also part of `npm run bench:gate`. Every check comes from a new client, so once the table
is full, every check evicts the oldest client. Each size gets 3x its capacity of warm-up checks,
then 2x its capacity timed; the figures are the median of three runs.

| Clients tracked | Before (ns per check) | After (ns per check) | Speedup |
| ---: | ---: | ---: | ---: |
| 1,000 | 1,469 | 420 | 3.5x |
| 10,000 (the proxy's setting) | 12,105 | 381 | **32x** |
| 100,000 | 132,918 | 407 | **327x** |

Before, a check cost ten times more for each tenfold larger table: O(n). Now it costs the same at
every size: O(1).

### Page loads in Chromium

The command is `node bench/browser.mjs --against <before> --runs 9`. It loads every page in the
sitemap 9 times per side, alternating, each time in a fresh desktop context (1440×900, no cache).
The figures are medians of the main thread's work until the network is idle (Chrome DevTools
Protocol `Performance.getMetrics`).

| Page | Script (ms) | Layout and style (ms) | All main-thread tasks (ms) | JavaScript (KB) |
| --- | ---: | ---: | ---: | ---: |
| `/` | 75.0 → 79.9 | 259.7 → 255.6 | 560 → 584 | 591 → 590 |
| `/conference` | 68.5 → 71.9 | 170.1 → 164.6 | 427 → 412 | 564 → 564 |
| `/database-design-tutoring` | 59.4 → 58.8 | 161.6 → 153.6 | 381 → 376 | 566 → 565 |
| `/honor-student` | 67.9 → 73.1 | 173.1 → 178.5 | 412 → 390 | 566 → 565 |
| `/icccm` | 67.4 → 59.4 | 161.5 → 165.6 | 403 → 387 | 564 → 564 |
| `/intent-qa-system` | 61.3 → 52.7 | 232.8 → 210.3 | 438 → 409 | 564 → 564 |
| `/llama-marketing-system` | 64.2 → 59.2 | 266.3 → 234.3 | 567 → 556 | 568 → 569 |
| `/marketing-automation` | 64.7 → 52.6 | 211.1 → 216.9 | 422 → 433 | 563 → 563 |
| `/student-association` | 72.3 → 65.2 | 190.1 → 183.3 | 450 → 453 | 566 → 565 |
| **All pages** | **601 → 573 (1.05x)** | **1,826 → 1,763 (1.04x)** | **4,060 → 4,001 (1.01x)** | |

The browser does the same work as before. Before the segmenter fix below, it did not: measured
the same way against the base commit, all pages took 588 → 763 ms of script (+30%).

## What was changed

- **Rate-limiter eviction, O(n) → O(1)** (INVARIANTS.md, L7). Once the table was full, every new
  client evicted the oldest by iterating the Map from its start. V8 steps over every slot deleted
  since it last compacted the table, so each check cost time proportional to the table. During a
  flood from many addresses, which is when the limiter matters most, that was every request.
  - The clients are now also linked from oldest to newest, and eviction takes them from the
    front, so each client is linked and unlinked once.
  - The answers are unchanged: a differential test agrees with the previous implementation on
    5,000 request sequences, clocks that go backwards included.
  - A test fails if a check costs 5 times more with 50,000 clients than with 1,000.
- **The grapheme segmenter is built on first use.** Phase 1 of this work made link texts split
  only between whole characters, with an `Intl.Segmenter` created when `lib/ui.ts` loads.
  - Every page's client components import that module. Constructing a segmenter loads ICU's
    break data: 14–25 ms of script on every page load, 30% more script in all.
  - Only one server component splits text, so the segmenter is now created when it is first
    needed. The browser bundles no longer contain it at all (7 chunks did).
  - The interleaved browser benchmark found this regression. The checks of phases 1–3 could
    not, since they test behaviour, not cost. A test now fails if importing the module constructs
    a segmenter.
- **`getClientIp` reads `X-Real-IP` only when `X-Forwarded-For` gives no address.** It had been
  reading both headers on every request since the helpers were simplified.

Nothing else on the server was worth changing for speed. The site's own code is at most 5.6% of
a page request, and the proxy's own checks are a few microseconds of the proxy layer's 0.4 ms.

## Where the time goes

This is a CPU profile of the server while it serves the home page (`node --cpu-prof`, 10.8 s of
busy samples; run `bench/http.mjs` with `NODE_OPTIONS="--cpu-prof"`), grouped by where the code
lives:

| Where | Share of server CPU |
| --- | ---: |
| React's renderers and Next.js's app renderer (`next/dist/compiled/next-server`) | 40.8% |
| Node.js internals: web streams, text encoding, async hooks, URL parsing | 22.2% |
| V8 built-ins (microtasks, `encodeInto`, regular expressions, `writev`) | 10.4% |
| Garbage collection | 6.7% |
| Next.js server (routing, base server, request handling) | ≈ 4% |
| Compiled server chunks that contain the site's own modules (with Next.js components) | ≤ 5.6% |
| Everything else | ≈ 10% |

The site's own code, including every component's render function, is at most 5.6% of a page
request. The rest is the cost of rendering React Server Components to HTML and streaming it,
which grows with the size of the page. The home page is 198 KB, 84 KB of which is the inline RSC
payload that React needs to hydrate it.

Per request, the layers add up like this (HTTP table):

| Layer | CPU per request |
| --- | ---: |
| A static file, which skips the proxy | 0.33–0.42 ms |
| A request the proxy answers itself (the scanner probe) | about 0.4 ms more |
| A prerendered file behind the proxy (`robots.txt`) | about 1.5 ms |
| A render, client router's payload | 5 ms |
| A render, 404 page | 7.3 ms |
| A render, detail page | 12.8 ms |
| A render, home page | 18.2 ms |

## The limit for pages, with proof

The goal was a 100x speedup or the hardware limit. The rate limiter's check got there at large
tables and 32x at the proxy's size (above). Pages cannot get anywhere near 100x while every page
carries a per-request nonce, and no work on the site's code changes that:

1. **Every page request is a full render.**
   - Invariant R5 (INVARIANTS.md) requires a fresh nonce in every page. Next.js writes the nonce
     into its script tags while rendering, taking it from the request's CSP header.
   - Its CSP guide (`node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`)
     says so directly. With nonces, "all pages must be dynamically rendered": static
     optimization and ISR are disabled, and Partial Prerendering is incompatible.
   - The build output agrees: every page is `ƒ (Dynamic)`. So the server cost of a page is at
     least the cost of rendering it.
2. **The render is the framework's work, not the site's.** In the profile above, at most 5.6% of
   the busy time is in chunks that contain the site's own modules, and those chunks also hold
   Next.js components. By Amdahl's law, making all of the site's own code free would speed a
   page up by at most 1 / (1 − 0.056) = 1.06x.
3. **Even a page with no content pays the pipeline.** The 404 page renders the shared layout and
   one short message: 91 elements, a tenth of the home page's 910. It still costs 7.3 ms of CPU
   per request, against 18.2 ms for the home page. Emptying the home page entirely would
   therefore make it at most 2.5x faster while it is rendered per request. The rest is the
   layout and the pipeline that every request pays.

What the nonce costs, measured rather than estimated. Two measurements give the rows below:
`bench/http.mjs --floor`, and a throwaway build whose layout does not read the nonce, so Next.js
prerenders every page.

| Way of serving the home page | CPU ms per request | Requests/s | Against today |
| --- | ---: | ---: | ---: |
| Today: rendered per request with a fresh nonce (R5) | 18.2 | 62 | 1x |
| Prerendered by Next.js, no nonce (throwaway build) | 3.02 | 370 | 6.0x |
| The cheapest answer Next.js gives: a 17 KB static file, no proxy | 0.33–0.42 | 2,800–3,600 | at most 55x |
| Bare `node:http` server: the finished page, a fresh nonce stamped in | 0.18–0.21 | 3,700–4,000 | 86–103x |

The ranges are the spread over separate runs.

**The prerendered build is the only one of these that Next.js supports, and it gives up R5.**
Its scripts carry no nonce, so the CSP would have to allow them by hash. Next.js's experimental
`sri` option covers external scripts. The inline scripts that carry the React Server Components
payload would need their hashes computed after each build and sent per page. That is a change to
the site's security policy and build, so it is left to the owner rather than made here.

**The bare server is the floor on this hardware for any server that must send a fresh nonce.**
It does nothing but generate the nonce and copy the page's bytes to the socket. A 100x speedup of
the home page means 0.18 ms of CPU per request, and only the bare server comes near that
(0.18–0.21 ms).

- **100x is the floor itself.** It is what this machine needs to send this page from Node.js at
  all, with no rendering, routing or request checks left in the budget.
- **Anything built on Next.js stays at or below 55x,** since its cheapest answer, a small static
  file, already costs 0.33 ms or more.
- **The site's own code can win at most 1.06x** while the nonce is per request.
