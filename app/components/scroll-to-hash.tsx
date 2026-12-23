"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";

/** The path of the page on screen. */
let shown = "";
// Back/Forward restores its own scroll position; the next page to mount must leave it alone.
let traversed = false;
if (typeof window !== "undefined") {
  shown = window.location.pathname;
  // Ahead of the router's own listener, which may bring the page at once.
  window.addEventListener("popstate", () => {
    traversed = window.location.pathname !== shown; // A #link within the page fires it too.
  }, { capture: true });
}

/** What the URL's #hash names, once it is on the page. */
function hashTarget(): HTMLElement | null {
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
    const afterTraversal = traversed;
    traversed = false;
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
    if (path === shown) return; // A full load is the browser's to place.
    shown = path;
    if (!traversed && window.location.hash && !hashTarget()) window.scrollTo({ top: 0, behavior: "instant" });
  }, [path]);

  return null;
}
