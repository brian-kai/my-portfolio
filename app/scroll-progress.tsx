"use client";

import { useRef } from "react";
import { readingProgress } from "../lib/ui";
import { usePageView } from "./use-page-view";

/**
 * Thin bar showing how far the page has been read: along the bottom of the nav by default, or
 * wherever `className` places it (the homepage puts one along the top of the window from lg up).
 */
export default function ScrollProgress({ className = "absolute inset-x-0 bottom-0" }: { className?: string }) {
  const barRef = useRef<HTMLDivElement>(null);

  usePageView((view) => {
    if (barRef.current) barRef.current.style.transform = `scaleX(${readingProgress(view)})`;
  });

  return (
    <div className={`pointer-events-none h-[2px] overflow-hidden ${className}`} aria-hidden="true">
      <div
        ref={barRef}
        className="h-full origin-left bg-gradient-to-r from-[rgb(var(--accent)/0.6)] via-accent to-accent-strong opacity-85"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
