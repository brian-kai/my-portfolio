"use client";

import { useEffect } from "react";

const CARD_SELECTOR =
  ".surface-card:not([data-no-spotlight]), .surface-card-interactive:not([data-no-spotlight]), .surface-panel[data-spotlight]:not([data-no-spotlight]), .proof-cell";

export default function CardSpotlight() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("main");
    if (!root) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let activeCard: HTMLElement | null = null;
    let pendingTarget: HTMLElement | null = null;
    let pendingX = 0;
    let pendingY = 0;
    let frameId: number | null = null;

    const clearActive = () => {
      pendingTarget = null;
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
      if (activeCard) {
        activeCard.removeAttribute("data-spotlight-active");
        activeCard = null;
      }
    };

    const flush = () => {
      frameId = null;
      if (reducedMotion.matches || !pendingTarget || !pendingTarget.isConnected) {
        clearActive();
        return;
      }

      const rect = pendingTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        clearActive();
        return;
      }

      if (activeCard && activeCard !== pendingTarget) {
        activeCard.removeAttribute("data-spotlight-active");
      }

      const x = Math.round(pendingX - rect.left);
      const y = Math.round(pendingY - rect.top);
      pendingTarget.style.setProperty("--spotlight-x", `${x}px`);
      pendingTarget.style.setProperty("--spotlight-y", `${y}px`);
      if (pendingTarget.getAttribute("data-spotlight-active") !== "true") {
        pendingTarget.setAttribute("data-spotlight-active", "true");
      }
      activeCard = pendingTarget;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (reducedMotion.matches) {
        clearActive();
        return;
      }

      const target =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(CARD_SELECTOR)
          : null;

      pendingTarget = target && root.contains(target) ? target : null;
      pendingX = event.clientX;
      pendingY = event.clientY;

      if (frameId === null) {
        frameId = window.requestAnimationFrame(flush);
      }
    };

    const handleMotionChange = () => {
      if (reducedMotion.matches) {
        clearActive();
      }
    };

    root.addEventListener("pointermove", handlePointerMove, { passive: true });
    root.addEventListener("pointerleave", clearActive);
    window.addEventListener("blur", clearActive);
    reducedMotion.addEventListener("change", handleMotionChange);

    return () => {
      root.removeEventListener("pointermove", handlePointerMove);
      root.removeEventListener("pointerleave", clearActive);
      window.removeEventListener("blur", clearActive);
      reducedMotion.removeEventListener("change", handleMotionChange);
      clearActive();
    };
  }, []);

  return null;
}
