import { sectionAtReadingLine } from "../lib/ui";

/**
 * In-page navigation shared by the desktop section nav and the mobile menu.
 *
 * scrollIntoView() honours the page's scroll-padding-top, so the target lands below the
 * fixed nav exactly where a plain #hash link would put it. The URL is replaced rather
 * than pushed, so Back leaves the page instead of stepping through sections.
 */
export function scrollToSection(href: string) {
  const section = document.querySelector<HTMLElement>(href);
  if (!section) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  section.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  window.history.replaceState(null, "", href);

  // Move focus along with the scroll, so the next Tab continues inside the section
  // instead of in the nav. Deferred a frame: a closing menu restores focus to its trigger first.
  window.requestAnimationFrame(() => {
    if (!section.hasAttribute("tabindex")) section.setAttribute("tabindex", "-1");
    section.focus({ preventScroll: true });
  });
}

/** The in-page link (#id) of the section being read, by the reading-line rule in lib/ui.ts. */
export function findActiveSection(hrefs: readonly string[]): string | null {
  const sections = hrefs.flatMap((href) => {
    const element = href.startsWith("#") ? document.querySelector<HTMLElement>(href) : null;
    return element ? [{ href, top: element.getBoundingClientRect().top }] : [];
  });
  const index = sectionAtReadingLine(
    sections.map((section) => section.top),
    {
      scrollY: window.scrollY,
      viewportHeight: window.innerHeight,
      pageHeight: document.documentElement.scrollHeight,
    },
  );
  return index === null ? null : sections[index].href;
}
