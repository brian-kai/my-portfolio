"use client";

import { useEffect } from "react";

type PageRevealProps = {
  rootSelector?: string;
};

/** Progressive enhancement: above-the-fold content never animates from opacity 0 (preserves LCP). */
export default function PageReveal({ rootSelector = "main" }: PageRevealProps) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(rootSelector);
    if (!root || !("IntersectionObserver" in window)) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Map<HTMLElement, Animation>();
    const seen = new WeakSet<HTMLElement>();
    const targets = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-group] > *"),
    );

    const foldThreshold = window.innerHeight * 0.95;
    const pendingTargets: HTMLElement[] = [];

    for (const target of targets) {
      const rect = target.getBoundingClientRect();
      if (rect.top < foldThreshold) {
        seen.add(target);
        continue;
      }
      pendingTargets.push(target);
    }

    if (pendingTargets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const element = entry.target as HTMLElement;
          if (!entry.isIntersecting || seen.has(element)) continue;
          seen.add(element);
          observer.unobserve(element);

          if (
            preference.matches ||
            element.contains(document.activeElement) ||
            typeof element.animate !== "function"
          ) {
            continue;
          }

          const siblings = element.parentElement?.hasAttribute("data-reveal-group")
            ? Array.from(element.parentElement.children)
            : [];
          const delay = Math.max(0, siblings.indexOf(element) % 3) * 65;

          const animation = element.animate(
            [
              { opacity: 0.01, translate: "0 14px" },
              { opacity: 1, translate: "0 0" },
            ],
            {
              duration: 460,
              delay,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "backwards",
            },
          );
          animations.set(element, animation);
          animation.onfinish = () => animations.delete(element);
          animation.oncancel = () => animations.delete(element);
        }
      },
      { threshold: 0.06 },
    );

    for (const target of pendingTargets) {
      observer.observe(target);
    }

    const stopMotion = () => {
      if (!preference.matches) return;
      animations.forEach((animation) => animation.cancel());
      animations.clear();
    };

    const revealFocused = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      for (const target of pendingTargets) {
        if (!target.contains(event.target)) continue;
        seen.add(target);
        observer.unobserve(target);
        animations.get(target)?.cancel();
        animations.delete(target);
      }
    };

    preference.addEventListener("change", stopMotion);
    root.addEventListener("focusin", revealFocused);

    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
      animations.clear();
      preference.removeEventListener("change", stopMotion);
      root.removeEventListener("focusin", revealFocused);
    };
  }, [rootSelector]);

  return null;
}
