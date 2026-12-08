"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import ProofViewer, { ZoomIcon } from "./proof-viewer";

type LightboxImageProps = {
  alt: string;
  className: string;
  priority?: boolean;
  sizes: string;
  src: StaticImageData;
  surface: "dark" | "paper";
  roundedClassName: string;
};

/** An image that opens in the viewer when clicked. */
export default function LightboxImage({ alt, className, priority, sizes, src, surface, roundedClassName }: LightboxImageProps) {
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
          className={`motion-reduce-transform ${className}`}
          priority={priority}
          sizes={sizes}
        />
        {/* Always visible, so the image reads as zoomable without hovering (and on touch screens). */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-[#070a0d]/80 text-white shadow-[0_8px_20px_rgba(0,0,0,0.45)] ring-1 ring-black/25 backdrop-blur-md transition group-hover:border-[rgb(var(--accent)/0.75)] group-hover:bg-[#070a0d]/95 group-hover:text-[rgb(var(--accent))]"
        >
          <ZoomIcon className="h-5 w-5" />
        </span>
        <span className="sr-only">放大檢視</span>
      </button>

      {isOpen ? (
        <ProofViewer
          currentIndex={0}
          items={[{ title: alt, image: src, alt }]}
          onClose={() => setIsOpen(false)}
        />
      ) : null}
    </>
  );
}
