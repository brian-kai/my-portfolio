"use client";

import { useEffect } from "react";

// Back/Forward restores its own scroll position; the next page to mount must leave it alone.
let traversed = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    traversed = true;
  });
}

/**
 * Lands a link like /#contact or /conference#first-place on its target.
 *
 * Every page streams in behind the loading skeleton (app/loading.tsx), so both ways of reaching
 * the target can miss it: after a client-side navigation Next.js looks for the id while only the
 * skeleton is on screen and scrolls to the top instead, and on a full load the browser may meet
 * the id while it is still in the hidden streamed markup. Rendered with the page's content, this
 * runs once that content is in place. It scrolls only while the page is still at the top, so a
 * position the browser or the reader already reached is never overridden.
 */
export default function ScrollToHash() {
  useEffect(() => {
    const afterTraversal = traversed;
    traversed = false;
    if (afterTraversal || window.scrollY > 0) return;

    let id: string;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      // An incomplete escape in a shared URL is just an unknown fragment.
      return;
    }
    const target = id ? document.getElementById(id) : null;
    // Honours the page's scroll-padding-top, like a native #hash jump; no animation on arrival.
    target?.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);

  return null;
}
