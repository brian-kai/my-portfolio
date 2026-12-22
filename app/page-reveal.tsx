"use client";

import { useEffect } from "react";
import CardSpotlight from "./components/card-spotlight";
import { layOutTheRest } from "./opening";

/** Watches for what the reader scrolls to. The observer reports every target once at the start: what is below the window then is still to come. */
function revealOnScroll() {
  const toCome = new WeakSet<Element>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, boundingClientRect } of entries) {
        if (boundingClientRect.top >= window.innerHeight) {
          toCome.add(target);
          continue;
        }
        observer.unobserve(target);
        // At the top of the page only the layout brings things into view; and focus must not land on something faint.
        if (!toCome.has(target) || window.scrollY <= 1 || target.contains(document.activeElement)) continue;

        const siblings = target.matches("[data-reveal-group] > *") ? Array.from(target.parentElement!.children) : [target];
        target.animate(
          [
            { opacity: 0.01, translate: "0 12px" },
            { opacity: 1, translate: "0 0" },
          ],
          {
            duration: 320,
            delay: (siblings.indexOf(target) % 3) * 45,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            fill: "backwards",
          },
        );
      }
    },
    { threshold: 0.06 },
  );

  for (const target of document.querySelectorAll("main :is([data-reveal], [data-reveal-group] > *)")) observer.observe(target);
  return observer;
}

/**
 * Finishes the page once its first screen is there. Then [data-reveal] and the children of a [data-reveal-group]
 * rise and fade in when the reader first scrolls to them. What is on screen when the page loads never does,
 * so it is not held up (LCP).
 */
export default function PageReveal() {
  useEffect(() => {
    let observer: IntersectionObserver | undefined;
    let left = false;
    void layOutTheRest().then(() => {
      if (!left && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) observer = revealOnScroll();
    });
    return () => {
      left = true;
      observer?.disconnect();
    };
  }, []);

  return <CardSpotlight />;
}
