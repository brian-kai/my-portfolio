"use client";

import { useEffect, useState } from "react";
import { READING_LINE } from "../lib/ui";
import { findActiveSection, watchClickedSection } from "./scroll-to-section";

/** Marks the point PAGE_END_SLACK px (lib/ui.ts) above the end of the page; see app/(home)/page.tsx. */
export const PAGE_END_MARKER = "[data-page-end]";

/**
 * The in-page link (#id) of the section being read, by the reading-line rule in lib/ui.ts, the
 * one the menu drawer and the subpages' nav use too, so they always agree; from a click on a nav
 * link until its scroll is over, the section clicked. `initial` is the answer at the top of the page,
 * for the server's HTML.
 *
 * IntersectionObserver says when to look, with no scroll listener. The rule's answer changes only
 * when a section's top crosses the reading line, and then that section starts or stops touching the
 * band between the top of the viewport and the line; or when the end of the page comes within
 * PAGE_END_SLACK px, and then the end marker enters or leaves the viewport. On each change the rule
 * is computed from the layout as it is, so the observers never have to agree with it to the pixel.
 */
export function useActiveSection(hrefs: readonly string[], initial: string | null = null): string | null {
  const [activeHref, setActiveHref] = useState(initial);
  const key = hrefs.join(" ");

  useEffect(() => {
    const list = key.split(" ");
    const update = () => setActiveHref(findActiveSection(list));

    // Observers report every target once when it is first observed, so this also sets the first value.
    const band = new IntersectionObserver(update, {
      rootMargin: `0px 0px -${((1 - READING_LINE) * 100).toFixed(3)}% 0px`,
    });
    for (const href of list) {
      const section = href.startsWith("#") ? document.querySelector(href) : null;
      if (section) band.observe(section);
    }
    const end = new IntersectionObserver(update);
    const marker = document.querySelector(PAGE_END_MARKER);
    if (marker) end.observe(marker);
    const unwatch = watchClickedSection(update);

    return () => {
      band.disconnect();
      end.disconnect();
      unwatch();
    };
  }, [key]);

  return activeHref;
}
