"use client";

import { usePathname } from "next/navigation";
import { useEffect, useReducer } from "react";

/**
 * Sees to it that a page is shown once it is here.
 *
 * Pressed while Next.js is still fetching its page ahead (on a phone, within half a second of the link coming
 * into view), a link could lead to an empty window: the page arrives while React is rendering, and the React in
 * Next.js 16.2 then forgets to come back for it. Any update makes it look again, so there is one every tenth
 * of a second until the page is there.
 *
 * The React in Next.js 16.5.3 does not forget. With that version this can go; pages.e2e.mjs tells.
 */
export default function PageArrival() {
  const path = usePathname();
  const [, lookAgain] = useReducer((times: number) => times + 1, 0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      // The skeleton is busy (app/skeletons/page-skeleton.tsx).
      if (document.querySelector("main:not([aria-busy])")) window.clearInterval(timer);
      else lookAgain();
    }, 100);
    return () => window.clearInterval(timer);
  }, [path]);

  return null;
}
