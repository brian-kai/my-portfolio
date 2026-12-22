// Property-based tests for the interaction rules that regressed before (see git history):
// PDF/external links (cb9edfd, #13), arrows wrapping alone (303f2e0), the section highlighted on
// the hero (11c07f9), back-to-top covering content (f78fe91, #14) and the phone image viewer (#13).
import assert from "node:assert/strict";
import test from "node:test";
import fc from "fast-check";
import {
  MAX_OPENING_ZOOM,
  MAX_ZOOM,
  NARROW_STAGE,
  PAGE_END_SLACK,
  READING_LINE,
  SCROLL_INTENT,
  ZOOM_STEP,
  clampZoom,
  fitWidth,
  isExternalHref,
  nextBackToTop,
  openingZoom,
  reachedSection,
  readingProgress,
  sectionAtReadingLine,
  splitLastCharacters,
} from "../../lib/ui";
import type { BackToTopState } from "../../lib/ui";

const segment = fc.stringMatching(/^[A-Za-z0-9_-]{1,12}$/);
const sitePath = fc.array(segment, { minLength: 1, maxLength: 4 }).map((parts) => `/${parts.join("/")}`);
const suffix = fc.oneof(fc.constant(""), fc.webQueryParameters().map((q) => `?${q}`), fc.webFragments().map((f) => `#${f}`));

// ---------------------------------------------------------------------------------------------
// Links: files and other sites never go through next/link (it prefetches whatever it points at).
// ---------------------------------------------------------------------------------------------

test("a link to a PDF is always external, whatever the letter case, query or fragment", () => {
  fc.assert(
    fc.property(sitePath, fc.mixedCase(fc.constant(".pdf")), suffix, (path, extension, rest) =>
      isExternalHref(`${path}${extension}${rest}`),
    ),
  );
});

test("an absolute http(s) URL is always external, and a site path or fragment never is", () => {
  fc.assert(
    fc.property(
      fc.webUrl({ validSchemes: ["http", "https"], withQueryParameters: true, withFragments: true }),
      fc.boolean(),
      (url, upper) => isExternalHref(upper ? url.replace(/^https?/, (scheme) => scheme.toUpperCase()) : url),
    ),
  );
  fc.assert(
    fc.property(sitePath, suffix, (path, rest) => {
      fc.pre(!/\.pdf$/i.test(path));
      return !isExternalHref(`${path}${rest}`) && !isExternalHref(`#${path.slice(1)}`);
    }),
  );
});

// ---------------------------------------------------------------------------------------------
// The last characters of a link text travel with its arrow, so the arrow never wraps alone.
// ---------------------------------------------------------------------------------------------

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const graphemesOf = (text: string) => Array.from(segmenter.segment(text), ({ segment: part }) => part);

test("splitLastCharacters is lossless, cuts only between whole characters and keeps two of them", () => {
  fc.assert(
    fc.property(fc.string({ unit: "grapheme", maxLength: 12 }), (text) => {
      const [head, tail] = splitLastCharacters(text);
      assert.equal(head + tail, text);
      assert.ok(head.isWellFormed() && tail.isWellFormed(), "no half of a surrogate pair");
      assert.deepEqual([...graphemesOf(head), ...graphemesOf(tail)], graphemesOf(text));
      assert.equal(graphemesOf(tail).length, Math.min(2, graphemesOf(text).length));
    }),
    { numRuns: 1000 },
  );
});

test("splitLastCharacters matches the old two-code-unit cut on Chinese and ASCII text", () => {
  const cjkOrAscii = fc.string({
    unit: fc.oneof(
      fc.integer({ min: 0x4e00, max: 0x9fff }).map((code) => String.fromCodePoint(code)),
      fc.constantFrom("、", "，", "。", "：", "（", "）", "／"),
      fc.string({ minLength: 1, maxLength: 1 }),
    ),
  });
  fc.assert(
    fc.property(cjkOrAscii, (text) => {
      assert.deepEqual(splitLastCharacters(text), [text.slice(0, -2), text.slice(-2)]);
    }),
  );
});

test("lib/ui builds its grapheme segmenter on first use, not on import", async () => {
  // Every page's client components import lib/ui, and building a Segmenter costs a browser about
  // 15 ms of script on each page load (docs/PERFORMANCE.md); only server components split text.
  const Original = Intl.Segmenter;
  let built = 0;
  Object.assign(Intl, {
    Segmenter: class extends Original {
      constructor(...args: ConstructorParameters<typeof Original>) {
        super(...args);
        built += 1;
      }
    },
  });
  try {
    const fresh = await import(`../../lib/ui.ts?fresh=${Date.now()}`);
    assert.equal(built, 0, "importing lib/ui built a Segmenter");
    fresh.splitLastCharacters("看作品");
    fresh.splitLastCharacters("Projects");
    assert.equal(built, 1);
  } finally {
    Object.assign(Intl, { Segmenter: Original });
  }
});

// ---------------------------------------------------------------------------------------------
// Section highlighting: none on the hero, the section under the reading line, the last at the end.
// ---------------------------------------------------------------------------------------------

const pageLayout = fc
  .record({
    heroHeight: fc.integer({ min: 0, max: 3000 }),
    sectionHeights: fc.array(fc.integer({ min: 1, max: 2500 }), { minLength: 1, maxLength: 8 }),
    footerHeight: fc.integer({ min: 0, max: 600 }),
    viewportHeight: fc.integer({ min: 300, max: 1400 }),
  })
  .map((layout) => {
    const starts: number[] = [];
    let offset = layout.heroHeight;
    for (const height of layout.sectionHeights) {
      starts.push(offset);
      offset += height;
    }
    const pageHeight = Math.max(offset + layout.footerHeight, layout.viewportHeight);
    return { ...layout, starts, pageHeight, maxScroll: pageHeight - layout.viewportHeight };
  });

function viewAt(layout: { starts: number[]; viewportHeight: number; pageHeight: number }, scrollY: number) {
  return {
    tops: layout.starts.map((start) => start - scrollY),
    view: { scrollY, viewportHeight: layout.viewportHeight, pageHeight: layout.pageHeight },
  };
}

test("the highlighted section is the one under the reading line; none above the first section", () => {
  fc.assert(
    fc.property(pageLayout, fc.double({ min: 0, max: 1, noNaN: true }), (layout, position) => {
      const scrollY = Math.round(position * layout.maxScroll);
      const { tops, view } = viewAt(layout, scrollY);
      const active = sectionAtReadingLine(tops, view);
      const line = layout.viewportHeight * READING_LINE;
      if (scrollY + layout.viewportHeight >= layout.pageHeight - PAGE_END_SLACK) {
        assert.equal(active, tops.length - 1, "the last section is current at the end of the page");
      } else if (tops[0] > line) {
        assert.equal(active, null, "nothing is highlighted while the reader is above the first section");
      } else {
        assert.notEqual(active, null);
        const index = active as number;
        assert.ok(tops[index] <= line);
        assert.ok(index === tops.length - 1 || tops[index + 1] > line);
      }
    }),
    { numRuns: 1000 },
  );
});

test("scrolling down never moves the highlight back to an earlier section", () => {
  fc.assert(
    fc.property(pageLayout, fc.array(fc.double({ min: 0, max: 1, noNaN: true }), { minLength: 2, maxLength: 12 }), (layout, positions) => {
      const order = positions.map((p) => Math.round(p * layout.maxScroll)).sort((a, b) => a - b);
      let previous = -1;
      for (const scrollY of order) {
        const { tops, view } = viewAt(layout, scrollY);
        const index = sectionAtReadingLine(tops, view) ?? -1;
        assert.ok(index >= previous, `highlight went from ${previous} back to ${index} at scrollY ${scrollY}`);
        previous = index;
      }
    }),
    { numRuns: 1000 },
  );
});

test("a scroll to a section has arrived where its link lands or the page ends; stopped elsewhere, only if the reader is in it", () => {
  fc.assert(
    fc.property(
      pageLayout,
      fc.nat(),
      fc.double({ min: 0, max: READING_LINE, noNaN: true }),
      fc.double({ min: 0, max: 1, noNaN: true }),
      (layout, pick, share, position) => {
        const index = pick % layout.starts.length;
        const landing = share * layout.viewportHeight; // scroll-padding-top, above the reading line
        fc.pre(layout.starts[index] >= landing);
        const at = (scrollY: number) => {
          const { tops, view } = viewAt(layout, scrollY);
          const section = { top: tops[index], bottom: tops[index] + layout.sectionHeights[index] };
          return { section, reached: reachedSection(section, landing, view), reading: sectionAtReadingLine(tops, view) };
        };
        assert.ok(at(Math.min(layout.starts[index] - landing, layout.maxScroll)).reached, "not there after the scroll its link makes");

        const scrollY = Math.round(position * layout.maxScroll);
        const stopped = at(scrollY);
        const landed = Math.abs(stopped.section.top - landing) <= 2;
        const atEnd = scrollY + layout.viewportHeight >= layout.pageHeight - PAGE_END_SLACK;
        if (!landed && !atEnd) {
          const inFooter = stopped.section.bottom <= layout.viewportHeight * READING_LINE; // past the last section
          assert.equal(stopped.reached, stopped.reading === index && !inFooter);
        }
        if (atEnd && stopped.section.top >= layout.viewportHeight) assert.ok(!stopped.reached, "out of view below the window");
      },
    ),
    { numRuns: 1000 },
  );
});

test("the reading-progress bar stays within [0, 1], also while iOS overscrolls past either end", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 50_000 }),
      fc.integer({ min: 1, max: 2000 }),
      fc.integer({ min: -400, max: 50_400 }),
      (pageHeight, viewportHeight, scrollY) => {
        const progress = readingProgress({ scrollY, viewportHeight, pageHeight });
        assert.ok(progress >= 0 && progress <= 1, `progress ${progress} at scrollY ${scrollY}`);
        const max = pageHeight - viewportHeight;
        if (max > 0 && scrollY >= 0 && scrollY <= max) assert.equal(progress, scrollY / max);
      },
    ),
    { numRuns: 1000 },
  );
});

// ---------------------------------------------------------------------------------------------
// Back-to-top: never on the first screen, shown when scrolling up or at the end, hidden going down.
// ---------------------------------------------------------------------------------------------

const scrollSession = fc
  .record({
    viewportHeight: fc.integer({ min: 300, max: 1400 }),
    extraHeight: fc.integer({ min: 0, max: 20_000 }),
    steps: fc.array(
      fc.oneof(fc.integer({ min: -SCROLL_INTENT, max: SCROLL_INTENT }), fc.integer({ min: -3000, max: 3000 })),
      { minLength: 1, maxLength: 60 },
    ),
  })
  .map(({ viewportHeight, extraHeight, steps }) => ({
    viewportHeight,
    pageHeight: viewportHeight + extraHeight,
    maxScroll: extraHeight,
    steps,
  }));

test("back-to-top follows the reader's scroll direction and stays off the first screen", () => {
  fc.assert(
    fc.property(scrollSession, ({ viewportHeight, pageHeight, maxScroll, steps }) => {
      let scrollY = 0;
      let state: BackToTopState = { visible: false, anchorY: 0 };
      // Intent is measured from where the reader last moved on purpose, which the test tracks
      // itself: many small steps in one direction add up to intent, back-and-forth jitter does not.
      let intentFrom = 0;
      for (const step of steps) {
        const before = state.visible;
        scrollY = Math.min(Math.max(scrollY + step, 0), maxScroll);
        state = nextBackToTop(state, { scrollY, viewportHeight, pageHeight });
        const pastFirstScreen = scrollY > viewportHeight * 0.6;
        const atEnd = scrollY + viewportHeight >= pageHeight - PAGE_END_SLACK;
        const movement = scrollY - intentFrom;
        if (Math.abs(movement) > SCROLL_INTENT) intentFrom = scrollY;

        if (!pastFirstScreen) assert.equal(state.visible, false, "visible on the first screen");
        else if (atEnd) assert.equal(state.visible, true, "hidden at the end of the page");
        else if (movement < -SCROLL_INTENT) assert.equal(state.visible, true, "hidden while scrolling up");
        else if (movement > SCROLL_INTENT) assert.equal(state.visible, false, "covering content while scrolling down");
        else assert.equal(state.visible, before, "flickered on scroll jitter");
      }
    }),
    { numRuns: 1000 },
  );
});

test("scrolling up slowly, in steps too small to count on their own, still shows back-to-top", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 300, max: 1400 }),
      fc.array(fc.integer({ min: 1, max: SCROLL_INTENT }), { minLength: 1, maxLength: 40 }),
      (viewportHeight, upSteps) => {
        const total = upSteps.reduce((sum, step) => sum + step, 0);
        fc.pre(total > SCROLL_INTENT);
        const pageHeight = viewportHeight * 20;
        let scrollY = viewportHeight * 5; // well past the first screen, far from the end
        let state = nextBackToTop({ visible: false, anchorY: 0 }, { scrollY, viewportHeight, pageHeight });
        assert.equal(state.visible, false, "visible while reading down");
        for (const step of upSteps) {
          scrollY -= step;
          state = nextBackToTop(state, { scrollY, viewportHeight, pageHeight });
        }
        assert.equal(state.visible, true, `hidden after scrolling up ${total}px in ${upSteps.length} small steps`);
      },
    ),
    { numRuns: 1000 },
  );
});

// ---------------------------------------------------------------------------------------------
// Image viewer: zoom is relative to "fit"; a wide image on a phone opens filling the height.
// ---------------------------------------------------------------------------------------------

const stageArb = fc.record({ width: fc.integer({ min: 200, max: 2400 }), height: fc.integer({ min: 200, max: 1600 }) });
const ratioArb = fc
  .record({ width: fc.integer({ min: 50, max: 6000 }), height: fc.integer({ min: 50, max: 6000 }) })
  .map(({ width, height }) => width / height);
/** The frame around the picture: padding and border on each side (px); 0 is a bare image. */
const insetArb = fc.integer({ min: 0, max: 24 });

test("at fit the whole image is visible, frame included, and the viewer never opens smaller than fit", () => {
  fc.assert(
    fc.property(stageArb, ratioArb, insetArb, (stage, ratio, inset) => {
      const fit = fitWidth(stage, ratio, inset);
      assert.ok(fit > 0, "a stage of 200px or more has room for a picture");
      assert.ok(fit + 2 * inset <= stage.width && fit / ratio + 2 * inset <= stage.height + 1e-9, "the frame overflows the stage");
      assert.ok(
        fit + 1 + 2 * inset > stage.width || (fit + 1) / ratio + 2 * inset > stage.height - 1e-6,
        "fit is not the widest picture that fits",
      );
      const opening = openingZoom(stage, ratio, inset);
      assert.ok(opening >= 1 && opening <= MAX_OPENING_ZOOM);
      if (stage.width >= NARROW_STAGE) assert.equal(opening, 1);
    }),
    { numRuns: 1000 },
  );
});

test("on a phone a wide image opens filling the stage height, frame included (up to the opening cap)", () => {
  fc.assert(
    fc.property(stageArb, ratioArb, insetArb, (stage, ratio, inset) => {
      fc.pre(stage.width < NARROW_STAGE && ratio > (stage.width - 2 * inset) / (stage.height - 2 * inset));
      const fit = fitWidth(stage, ratio, inset);
      fc.pre(fit > 0);
      const openedHeight = (fit * openingZoom(stage, ratio, inset)) / ratio + 2 * inset;
      const expected = Math.min(stage.height, (fit * MAX_OPENING_ZOOM) / ratio + 2 * inset);
      assert.ok(Math.abs(openedHeight - expected) < 1e-6, `opened ${openedHeight}px tall, expected ${expected}px`);
    }),
    { numRuns: 1000 },
  );
});

test("any sequence of zoom controls keeps zoom within [1, MAX_ZOOM], and in/out steps are inverse", () => {
  const action = fc.constantFrom("in", "out", "fit", "wheel-in", "wheel-out");
  fc.assert(
    fc.property(fc.double({ min: 1, max: MAX_OPENING_ZOOM, noNaN: true }), fc.array(action, { maxLength: 40 }), (start, actions) => {
      let zoom = start;
      for (const next of actions) {
        const before = zoom;
        if (next === "fit") zoom = 1;
        else if (next === "in") zoom = clampZoom(zoom * ZOOM_STEP);
        else if (next === "out") zoom = clampZoom(zoom / ZOOM_STEP);
        else if (next === "wheel-in") zoom = clampZoom(zoom * 1.12);
        else zoom = clampZoom(zoom / 1.12);
        assert.ok(zoom >= 1 && zoom <= MAX_ZOOM);
        if (next === "in" && before * ZOOM_STEP <= MAX_ZOOM) {
          assert.ok(Math.abs(clampZoom(zoom / ZOOM_STEP) - before) < 1e-9);
        }
      }
    }),
    { numRuns: 1000 },
  );
});
