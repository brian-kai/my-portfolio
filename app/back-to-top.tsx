"use client";

import { useRef, useState } from "react";
import { nextBackToTop, type BackToTopState } from "../lib/ui";
import Icon from "./components/icons";
import { usePageView } from "./use-page-view";

/**
 * Appears only while the reader scrolls back up (or has reached the end of the page).
 * While reading downwards it stays out of the way, so it never sits on top of the text
 * and buttons at the right edge of the content column. It is a layer below the bar, and so
 * below the drawer that opens from it.
 *
 * 16px from the corner and 44px on phones, 24px and 48px from md. At the end of the page it is
 * always shown, so the homepage footer's bottom padding (app/site-footer.tsx) is that offset and
 * size plus 24px of clearance: change them together.
 */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);
  const state = useRef<BackToTopState>(null);

  usePageView((view) => {
    state.current = nextBackToTop(state.current ?? { visible: false, anchorY: view.scrollY }, view);
    setVisible(state.current.visible);
  });

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });

    if (window.location.hash) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }

    const content = document.getElementById("content");
    if (content) {
      if (!content.hasAttribute("tabindex")) content.setAttribute("tabindex", "-1");
      content.focus({ preventScroll: true });
    }
  };

  return (
    <a
      href="#"
      onClick={handleClick}
      aria-label="回到頁面頂端"
      title="回到頂端"
      aria-hidden={!visible}
      tabIndex={visible ? undefined : -1}
      className={`pressable z-float fixed bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full border border-line-default bg-elevated/92 text-ink shadow-[var(--shadow-panel)] backdrop-blur-md transition duration-150 ease-out motion-safe:hover:-translate-y-0.5 hover:border-[rgb(var(--accent)/0.45)] hover:bg-surface-hover hover:text-accent-strong md:bottom-6 md:right-6 md:h-12 md:w-12 ${
        visible ? "opacity-100" : "pointer-events-none motion-safe:translate-y-2 opacity-0"
      }`}
    >
      <Icon name="up" />
    </a>
  );
}
