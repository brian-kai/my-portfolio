import { reachedSection, sectionAtReadingLine } from "../lib/ui";
import { pageView } from "./use-page-view";

// The section whose nav link was clicked. It is the current one from the click on, in every nav
// (findActiveSection), so the highlight moves once, to where the reader is going, instead of running
// through the sections the page passes on the way.
let clicked: { href: string; section: HTMLElement } | null = null;
let release = () => {};
const watchers = new Set<() => void>();
const notify = () => watchers.forEach((update) => update());

/** Calls `update` when a click makes a section the current one, and when the reading line decides again. */
export function watchClickedSection(update: () => void): () => void {
  watchers.add(update);
  return () => void watchers.delete(update);
}

/** The page is at rest once it has come no closer for this long (ms), over a few frames at least. */
const REST_TIME = 100;
const REST_FRAMES = 5;
/** Farther from the section than it has been by this much (px), the page is on its way elsewhere. */
const TURNED_AWAY = 16;

/**
 * Holds `section` as the current one for as long as the page comes closer to it, and once there until
 * the page next moves. If the reader takes the scroll over and turns away, goes past the section or
 * stops short of it, the reading line decides again at once.
 */
function hold(href: string, section: HTMLElement) {
  release(); // a newer click takes over from an older one
  clicked = { href, section };

  const controller = new AbortController();
  let frame = 0;
  release = () => {
    controller.abort();
    window.cancelAnimationFrame(frame);
    clicked = null;
    release = () => {};
  };
  const letGo = () => {
    release();
    notify();
  };

  const landing = navClearance();
  let closest = Infinity;
  let since = 0;
  let frames = 0;
  const watch = (now: number) => {
    const { top, bottom } = section.getBoundingClientRect();
    const distance = Math.abs(top - landing);
    if (distance < closest) {
      closest = distance;
      since = now;
      frames = 0;
    } else if (distance > closest + TURNED_AWAY) {
      return letGo();
    } else if (++frames >= REST_FRAMES && now - since >= REST_TIME) {
      if (!reachedSection({ top, bottom }, landing, pageView())) return letGo();
      // There: the reading line gives the same answer now, unless the page ended before the section
      // could reach the top (Skills in a very tall window) or the section is a very short one.
      for (const type of ["scroll", "resize"]) window.addEventListener(type, letGo, { signal: controller.signal, passive: true });
      return;
    }
    frame = window.requestAnimationFrame(watch);
  };
  frame = window.requestAnimationFrame(watch);
}

/** The page's scroll-padding-top (px): the fixed nav's clearance, where scrollIntoView() puts a section's top. */
export const navClearance = () => Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;

/** Smooth, or at once for a reader who prefers reduced motion. */
export const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/** Whether a click is the browser's to answer, such as one that opens a new tab. */
export const isModifiedClick = (event: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}) => event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey;

/**
 * In-page navigation shared by the desktop section navs and the mobile menu.
 *
 * scrollIntoView() honours the page's scroll-padding-top, so the target lands below the
 * fixed nav exactly where a plain #hash link would put it. The URL is replaced rather
 * than pushed, so Back leaves the page instead of stepping through sections.
 */
export function scrollToSection(href: string) {
  const section = document.querySelector<HTMLElement>(href);
  if (!section) return;

  hold(href, section);
  section.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  window.history.replaceState(null, "", href);
  notify();

  // Move focus along with the scroll, so the next Tab continues inside the section
  // instead of in the nav. Deferred a frame: a closing menu restores focus to its trigger first.
  window.requestAnimationFrame(() => {
    if (!section.hasAttribute("tabindex")) section.setAttribute("tabindex", "-1");
    section.focus({ preventScroll: true });
  });
}

/** A click on a section's link in the desktop navs. The drawer (app/mobile-menu.tsx) also closes on one. */
export function followSectionLink(event: React.MouseEvent, href: string) {
  if (isModifiedClick(event)) return;
  event.preventDefault();
  scrollToSection(href);
}

/**
 * The in-page link (#id) of the current section: the one whose nav link was just clicked, else the
 * one being read, by the reading-line rule in lib/ui.ts.
 */
export function findActiveSection(hrefs: readonly string[]): string | null {
  if (clicked?.section.isConnected && hrefs.includes(clicked.href)) return clicked.href;
  const sections = hrefs.flatMap((href) => {
    const element = href.startsWith("#") ? document.querySelector<HTMLElement>(href) : null;
    return element ? [{ href, top: element.getBoundingClientRect().top }] : [];
  });
  const index = sectionAtReadingLine(
    sections.map((section) => section.top),
    pageView(),
  );
  return index === null ? null : sections[index].href;
}
