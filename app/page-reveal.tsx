"use client";

import { useEffect } from "react";
import CardSpotlight from "./components/card-spotlight";

/** Progressive enhancement: above-the-fold content never animates from opacity 0 (preserves LCP). */
export default function PageReveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("main");
    if (!root || !("IntersectionObserver" in window)) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;

    const animations = new Map<HTMLElement, Animation>();
    const seen = new WeakSet<HTMLElement>();
    const targets = Array.from(
      new Set(root.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-group] > *")),
    );

    const foldThreshold = window.innerHeight;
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
            (window.scrollY <= 1 && entry.boundingClientRect.top < window.innerHeight) ||
            element.contains(document.activeElement) ||
            typeof element.animate !== "function"
          ) {
            continue;
          }

          const siblings = element.parentElement?.hasAttribute("data-reveal-group")
            ? Array.from(element.parentElement.children)
            : [];
          const delay = Math.max(0, siblings.indexOf(element) % 3) * 45;

          const animation = element.animate(
            [
              { opacity: 0.01, translate: "0 12px" },
              { opacity: 1, translate: "0 0" },
            ],
            {
              duration: 320,
              delay,
              easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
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
  }, []);

  return <CardSpotlight />;
}
