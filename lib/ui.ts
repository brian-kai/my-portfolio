// Pure decisions behind the interactive components. They take measurements instead of reading the
// DOM, so every rule here is covered by property tests (tests/properties/ui.property.test.ts).

/**
 * Files and other sites open in a new tab as plain anchors. next/link would prefetch them, which
 * downloads a PDF as soon as its link scrolls into view.
 */
export function isExternalHref(href: string): boolean {
  return /^https?:/i.test(href) || /\.pdf(?:[?#]|$)/i.test(href);
}

// Created on first use: constructing a Segmenter loads ICU's break data, about 15 ms of script in
// a browser, and every page's client components import this module without ever splitting text.
let graphemes: Intl.Segmenter | undefined;

/**
 * Splits off the last two characters of a link text, which are rendered together with the link's
 * arrow so the arrow never wraps onto a line of its own. Splits between whole characters only, so
 * an emoji or an accented letter is never cut in half.
 */
export function splitLastCharacters(text: string, count = 2): [head: string, tail: string] {
  graphemes ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const characters = Array.from(graphemes.segment(text), ({ segment }) => segment);
  const cut = Math.max(0, characters.length - count);
  return [characters.slice(0, cut).join(""), characters.slice(cut).join("")];
}

/** The reading line sits this far down the viewport; the section under it is the current one. */
export const READING_LINE = 0.35;
/** Within this distance (px) of the bottom of the page, the last section is the current one. */
export const PAGE_END_SLACK = 24;

/** Where the page is scrolled to, in px. */
export type PageView = { scrollY: number; viewportHeight: number; pageHeight: number };

/**
 * Index of the section being read: the last one whose top has reached the reading line, the last
 * one at the end of the page, and none while the reader is still above the first section.
 * `tops` are the sections' viewport-relative tops, in document order.
 */
export function sectionAtReadingLine(
  tops: readonly number[],
  view: PageView,
): number | null {
  if (tops.length === 0) return null;
  if (atPageEnd(view)) return tops.length - 1;
  let current: number | null = null;
  tops.forEach((top, index) => {
    if (top <= view.viewportHeight * READING_LINE) current = index;
  });
  return current;
}

const atPageEnd = (view: PageView) => view.scrollY + view.viewportHeight >= view.pageHeight - PAGE_END_SLACK;

/**
 * Whether a scroll to a section got there: its top is at `landing`, where a link puts it, or it is
 * under the reading line, or in view where the page ends. Not if the reader stopped on the way.
 */
export function reachedSection(section: { top: number; bottom: number }, landing: number, view: PageView): boolean {
  if (Math.abs(section.top - landing) <= 2) return true;
  const line = view.viewportHeight * READING_LINE;
  if (section.top <= line && section.bottom > line) return true;
  return atPageEnd(view) && section.top < view.viewportHeight && section.bottom > 0;
}

/** Share of the page scrolled past, for the reading-progress bar. */
export function readingProgress(view: PageView): number {
  const max = view.pageHeight - view.viewportHeight;
  // iOS reports a negative scrollY (or one past the end) while the page bounces.
  return max > 0 ? Math.min(Math.max(view.scrollY / max, 0), 1) : 0;
}

/** Scroll movements smaller than this (px) are jitter, not intent. */
export const SCROLL_INTENT = 6;

export type BackToTopState = { visible: boolean; anchorY: number };

/**
 * Back-to-top appears past the first screen while the reader scrolls back up or has reached the
 * end of the page, and hides as soon as they scroll down again, so it never covers what they read.
 */
export function nextBackToTop(
  state: BackToTopState,
  view: PageView,
): BackToTopState {
  const { scrollY, viewportHeight, pageHeight } = view;
  const delta = scrollY - state.anchorY;
  let visible = state.visible;
  if (scrollY <= viewportHeight * 0.6) visible = false;
  else if (scrollY + viewportHeight >= pageHeight - PAGE_END_SLACK || delta < -SCROLL_INTENT) visible = true;
  else if (delta > SCROLL_INTENT) visible = false;
  return { visible, anchorY: Math.abs(delta) > SCROLL_INTENT ? scrollY : state.anchorY };
}

export const MAX_ZOOM = 6;
export const ZOOM_STEP = 1.5;
/** On a phone, a wide image opens filling the height, but at most this much larger than "fit". */
export const MAX_OPENING_ZOOM = 3;
/** Stages narrower than this (px) count as phones. */
export const NARROW_STAGE = 640;

/**
 * Width (px) of the picture at which an image of this aspect ratio is fully visible in the stage,
 * together with its frame: `inset` px of padding and border on every side.
 */
export function fitWidth(stage: { width: number; height: number }, ratio: number, inset = 0): number {
  return Math.max(0, Math.min(stage.width - 2 * inset, Math.floor((stage.height - 2 * inset) * ratio)));
}

/**
 * Zoom (relative to fit) the viewer opens at: on a phone a wide image fills the stage height (its
 * frame included) and pans sideways instead of opening smaller than it was on the page; elsewhere
 * it opens at fit.
 */
export function openingZoom(stage: { width: number; height: number }, ratio: number, inset = 0): number {
  const fit = fitWidth(stage, ratio, inset);
  if (!fit || stage.width >= NARROW_STAGE) return 1;
  return Math.min(Math.max(((stage.height - 2 * inset) * ratio) / fit, 1), MAX_OPENING_ZOOM);
}

export function clampZoom(zoom: number): number {
  return Math.min(Math.max(zoom, 1), MAX_ZOOM);
}
