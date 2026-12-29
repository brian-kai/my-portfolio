"use client";

import { useEffect, useState } from "react";
import { READING_LINE } from "../lib/ui";
import { findActiveSection, watchClickedSection } from "./scroll-to-section";

/** Marks the point PAGE_END_SLACK px (lib/ui.ts) above the end of the page; app/components/page-end.tsx. */
const PAGE_END_MARKER = "[data-page-end]";

/**
 * The in-page link (#id) of the section being read, by the reading-line rule in lib/ui.ts, the
 * one the menu drawer uses too, so they always agree; from a click on a nav link until its scroll
 * is over, the section clicked. `initial` is the answer at the top of the page, for the server's HTML.
 *
 * IntersectionObserver says when to look, with no scroll listener. The rule's answer changes only
 * when a section's top crosses the reading line, and then that section starts or stops touching the
 * band between the top of the viewport and the line; or when the end of the page comes within
 * PAGE_END_SLACK px, and then the end marker enters or leaves the viewport. On each change the rule
 * is computed from the layout as it is, so the observers never have to agree with it to the pixel.
 */
export function useActiveSection(
  hrefs: readonly string[],
  { initial = null, syncHash = false }: { initial?: string | null; syncHash?: boolean } = {},
): string | null {
  const [activeHref, setActiveHref] = useState(initial);
  const key = hrefs.join(" ");

  useEffect(() => {
    const list = key.split(" ");
    let previous: string | null | undefined;
    let pending = 0;
    let leavingTimer = 0;
    // Next treats a history edit as a new navigation. While a link is waiting for
    // its destination to load, even a hash edit could cancel that navigation.
    let leaving = false;
    const followLink = (event: MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
      if (link && (!link.target || link.target === "_self") && !link.hasAttribute("download") && link.origin === window.location.origin) {
        leaving = link.pathname !== window.location.pathname;
        window.clearTimeout(leavingTimer);
        if (leaving) {
          window.clearTimeout(pending);
          leavingTimer = window.setTimeout(() => {
            leaving = false;
          }, 2000);
        }
      }
    };
    if (syncHash) document.addEventListener("click", followLink, true);

    const update = () => {
      const current = findActiveSection(list);
      if (current === previous) return;

      const first = previous === undefined;
      previous = current;
      setActiveHref(current);

      // Leave the initial deep link and the browser's Back/Forward position alone.
      if (!syncHash || first) return;
      window.clearTimeout(pending);
      const { href, hash, pathname, search } = window.location;
      if (current === hash) return;
      let hashTarget: HTMLElement | null = null;
      if (hash.length > 1) {
        try {
          hashTarget = document.getElementById(decodeURIComponent(hash.slice(1)));
        } catch {
          hashTarget = null;
        }
      }
      // Keep a more specific anchor inside the active section (e.g. /conference#first-place inside #awards)
      // until the reader scrolls to another section or back to the top.
      const currentSection = current?.startsWith("#") ? document.querySelector(current) : null;
      if (currentSection && hashTarget && window.scrollY > 0 && currentSection.contains(hashTarget)) return;

      // Above the first section (or at scrollY === 0), only clear a section hash or an anchor inside one
      // of the tracked sections — never an unrelated hash such as #content (skip link).
      const next = current && window.scrollY > 0 ? current : null;
      const hashBelongsToSections =
        list.includes(hash) ||
        Boolean(hashTarget && list.some((item) => item.startsWith("#") && document.querySelector(item)?.contains(hashTarget)));
      if (!next && !hashBelongsToSections) return;

      // A keyboard activation can focus (and scroll to) a link just before the click.
      pending = window.setTimeout(() => {
        if (!leaving && window.location.href === href) window.history.replaceState(null, "", next ?? pathname + search);
      }, 100);
    };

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
      window.clearTimeout(pending);
      window.clearTimeout(leavingTimer);
      if (syncHash) document.removeEventListener("click", followLink, true);
      band.disconnect();
      end.disconnect();
      unwatch();
    };
  }, [key, syncHash]);

  return activeHref;
}
