"use client";

import { useEffect, useState } from "react";

/** Scrolling up by less than this (px) is treated as jitter, not intent. */
const DIRECTION_THRESHOLD = 6;

/**
 * Appears only while the reader scrolls back up (or has reached the end of the page).
 * While reading downwards it stays out of the way, so it never sits on top of the text
 * and buttons at the right edge of the content column.
 */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;

    const update = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      const pastFirstScreen = y > window.innerHeight * 0.6;
      const atPageEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 24;

      if (!pastFirstScreen) setVisible(false);
      else if (atPageEnd || delta < -DIRECTION_THRESHOLD) setVisible(true);
      else if (delta > DIRECTION_THRESHOLD) setVisible(false);

      if (Math.abs(delta) > DIRECTION_THRESHOLD) lastY = y;
    };

    const frame = window.requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, []);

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
      className={`pressable motion-reduce-transform z-nav fixed bottom-5 right-5 flex h-11 w-11 items-center justify-center rounded-full border border-[rgb(var(--accent)/0.35)] bg-[#070a0d]/88 text-[rgb(var(--accent))] shadow-[0_12px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-md transition hover:-translate-y-1 hover:border-[rgb(var(--accent)/0.85)] hover:bg-[#0c1217]/95 hover:text-white hover:shadow-[0_16px_36px_rgba(0,0,0,0.5),0_0_20px_rgb(var(--accent)/0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent))] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070a0d] md:bottom-6 md:right-6 md:h-12 md:w-12 ${
        visible ? "opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      }`}
    >
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-5 w-5"
      >
        <path d="M10 15.5V4.5M5.5 9 10 4.5 14.5 9" />
      </svg>
    </a>
  );
}
