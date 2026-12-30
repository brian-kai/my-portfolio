"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";

/** The path of the page on screen, and the state Next.js keeps in the history for it. */
let shown = "";
let shownState: unknown = null;
// Back/Forward restores its own scroll position; only the destination page leaves it alone.
let traversedPath: string | null = null;
if (typeof window !== "undefined") {
  shown = window.location.pathname;
  // Ahead of the router's own listener, which may bring the page at once.
  window.addEventListener("popstate", (event) => {
    const isTraversal = window.location.pathname !== shown; // A #link within the page fires it too.
    traversedPath = isTraversal ? window.location.pathname : null;
    if (event.state) {
      // On return to a section hash, Chrome can follow the fragment a second time
      // after restoring the saved position. Keep the offset it picked for this traversal.
      const { location, history } = window;
      if (isTraversal && location.hash && history.scrollRestoration === "auto") {
        history.scrollRestoration = "manual";
        requestAnimationFrame(() => { history.scrollRestoration = "auto"; });
      }
      return;
    }
    // Next.js ignores Back to an entry without its state: the address would change and the page stay.
    // The browser makes such an entry for a #link, and leaves one behind if the link is followed
    // before the scripts are here.
    if (isTraversal) window.location.reload();
    else window.history.replaceState(shownState, ""); // The same page, so the same state.
  }, { capture: true });
}

/** What the URL's #hash names, once it is on the page. */
export function hashTarget(): HTMLElement | null {
  try {
    return document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
  } catch {
    // An incomplete escape in a shared URL is just an unknown fragment.
    return null;
  }
}

/**
 * Lands a link like /#contact or /conference#first-place on its target.
 *
 * Every page streams in behind its loading skeleton (app/skeletons), so both ways of reaching
 * the target can miss it: after a client-side navigation Next.js looks for the id while only the
 * skeleton is on screen and leaves it at that, and on a full load the browser may meet the id
 * while it is still in the hidden streamed markup. Rendered with the page's content, this
 * runs once that content is in place. It scrolls only while the page is still at the top, so a
 * position the browser or the reader already reached is never overridden.
 */
export default function ScrollToHash() {
  useEffect(() => {
    const afterTraversal = traversedPath === shown;
    traversedPath = null;
    if (afterTraversal || window.scrollY > 0) return;

    // Honours the page's scroll-padding-top, like a native #hash jump; no animation on arrival.
    hashTarget()?.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);

  return null;
}

/**
 * Opens a page at its top while the target of the link to it is still to come.
 *
 * Next.js goes to the top of the next page by itself, but not for a link with a #hash: if the target
 * is not there yet, it leaves the window as far down as the last page was. The skeleton would show
 * from somewhere in its middle, and ScrollToHash would take that for a place the reader went to.
 * Rendered in the root layout, this runs with the skeleton, before it is painted.
 */
export function OpenAtTop() {
  const path = usePathname();

  useLayoutEffect(() => {
    shownState = window.history.state; // Next.js has just written it.
    if (path === shown) return; // A full load is the browser's to place.
    shown = path;
    if (traversedPath !== path) traversedPath = null;
    if (traversedPath === null && window.location.hash && !hashTarget()) window.scrollTo({ top: 0, behavior: "instant" });
  }, [path]);

  return null;
}
