"use client";

import { useEffect, useRef } from "react";
import { readingProgress } from "../lib/ui";

/**
 * Thin bar showing how far the page has been read: along the bottom of the nav by default, or
 * wherever `className` places it (the homepage puts one along the top of the window from lg up).
 */
export default function ScrollProgress({ className = "absolute inset-x-0 bottom-0" }: { className?: string }) {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = readingProgress({
        scrollY: window.scrollY,
        viewportHeight: window.innerHeight,
        pageHeight: document.documentElement.scrollHeight,
      });
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className={`pointer-events-none h-[2px] overflow-hidden ${className}`} aria-hidden="true">
      <div
        ref={barRef}
        className="h-full origin-left bg-gradient-to-r from-[rgb(var(--accent)/0.6)] via-[rgb(var(--accent))] to-[rgb(var(--accent-strong))] opacity-85"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
