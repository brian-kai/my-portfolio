"use client";

import { useEffect } from "react";

/** The cards that light up under the mouse, as in app/styles/surfaces-motion.css. */
const CARDS = ".surface-card, .surface-card-interactive, .surface-panel[data-spotlight], .proof-cell";

/** Moves the light on a card along with the mouse, once a frame. Whether it shows is up to the styles. */
export default function CardSpotlight() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;

    let frame = 0;
    let latest: PointerEvent;
    const move = () => {
      frame = 0;
      const card = latest.target instanceof Element && latest.target.closest<HTMLElement>(CARDS);
      if (!card) return;
      const { left, top } = card.getBoundingClientRect();
      card.style.setProperty("--spotlight-x", `${Math.round(latest.clientX - left)}px`);
      card.style.setProperty("--spotlight-y", `${Math.round(latest.clientY - top)}px`);
    };
    const follow = (event: PointerEvent) => {
      latest = event;
      frame ||= window.requestAnimationFrame(move);
    };

    window.addEventListener("pointermove", follow, { passive: true });
    return () => {
      window.removeEventListener("pointermove", follow);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
