"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import ProofViewer from "./proof-viewer";

type LightboxImageProps = {
  actionClassName?: string;
  actionLabel?: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes: string;
  src: StaticImageData;
  originalHref?: string;
  surface?: "dark" | "paper";
  roundedClassName?: string;
};

export default function LightboxImage({
  actionClassName,
  actionLabel,
  alt,
  className,
  priority,
  sizes,
  src,
  originalHref,
  surface = "dark",
  roundedClassName = "rounded-xl",
}: LightboxImageProps) {
  const [isOpen, setIsOpen] = useState(false);
  const surfaceClass = surface === "paper" ? "bg-white" : "bg-[#0a1014]";

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`pressable-subtle group relative block w-full cursor-zoom-in overflow-hidden text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent)/0.75)] ${roundedClassName} ${surfaceClass}`}
        aria-label={`放大檢視：${alt}`}
      >
        <Image
          src={src}
          alt={alt}
          className={className ? `motion-reduce-transform ${className}` : undefined}
          priority={priority}
          sizes={sizes}
        />
        {actionLabel ? (
          <span
            className={
              actionClassName
                ? `motion-reduce-transform ${actionClassName}`
                : "btn btn-secondary btn-sm btn-in-card m-3 w-fit"
            }
          >
            {actionLabel}
          </span>
        ) : null}
        {/* Always visible, so the image reads as zoomable without hovering (and on touch screens). */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-[#070a0d]/80 text-white shadow-[0_8px_20px_rgba(0,0,0,0.45)] ring-1 ring-black/25 backdrop-blur-md transition group-hover:border-[rgb(var(--accent)/0.75)] group-hover:bg-[#070a0d]/95 group-hover:text-[rgb(var(--accent))]"
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <circle cx="9" cy="9" r="5.6" />
            <path d="M13.2 13.2 17 17M9 6.6v4.8M6.6 9h4.8" />
          </svg>
        </span>
        <span className="sr-only">放大檢視</span>
      </button>

      {isOpen ? (
        <ProofViewer
          currentIndex={0}
          isOpen
          items={[{ title: alt, image: src, alt, originalHref }]}
          onClose={() => setIsOpen(false)}
        />
      ) : null}
    </>
  );
}
