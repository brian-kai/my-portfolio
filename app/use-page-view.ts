"use client";

import { useEffect, useEffectEvent } from "react";
import type { PageView } from "../lib/ui";

/** Where the window is on the page. */
export const pageView = (): PageView => ({
  scrollY: window.scrollY,
  viewportHeight: window.innerHeight,
  pageHeight: document.documentElement.scrollHeight,
});

/** Tells `onChange` where the window is on the page: at first, and when it scrolls or changes size, once a frame at most. */
export function usePageView(onChange: (view: PageView) => void) {
  const report = useEffectEvent(() => onChange(pageView()));

  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      frame ||= window.requestAnimationFrame(() => {
        frame = 0;
        report();
      });
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
}
