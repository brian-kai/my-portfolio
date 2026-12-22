"use client";

import Image, { type StaticImageData } from "next/image";
import { useState, type ReactNode } from "react";
import ProofViewer, { ZoomIcon } from "./viewer";

type LightboxImageProps = {
  alt: string;
  className: string;
  priority?: boolean;
  /** Unless the image is an SVG, which comes in one size. */
  sizes?: string;
  src: StaticImageData;
  /** Shown on the page in place of `src`, which the viewer opens. */
  preview?: StaticImageData;
  /** Laid over the image on the page. */
  children?: ReactNode;
  surface: "dark" | "paper" | "diagram";
  roundedClassName: string;
};

/** An image that opens in the viewer when clicked. */
export default function LightboxImage({
  alt,
  className,
  priority,
  sizes,
  src,
  preview = src,
  surface,
  roundedClassName,
  children,
}: LightboxImageProps) {
  const [isOpen, setIsOpen] = useState(false);
  const isDiagram = surface === "diagram";
  const surfaceClass = surface === "paper" ? "bg-white" : "bg-cell";
  const zoomBadge = (
    /* Always visible, so the image reads as zoomable without hovering (and on touch screens). */
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-line-default bg-[var(--bg-nav)] text-ink shadow-sm backdrop-blur-md transition duration-150 ease-out group-hover:border-[rgb(var(--accent)/0.65)] group-hover:bg-elevated group-hover:text-[rgb(var(--accent-strong))]"
    >
      <ZoomIcon className="h-5 w-5" />
    </span>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          isDiagram
            ? "pressable-subtle group relative block w-full cursor-zoom-in rounded-[var(--radius-card)] text-left transition duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent)/0.75)]"
            : `pressable-subtle group relative block w-full cursor-zoom-in overflow-hidden text-left transition duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent)/0.75)] ${roundedClassName} ${surfaceClass}`
        }
        aria-label={`放大檢視：${alt}`}
      >
        {isDiagram ? (
          <div className="media-diagram-frame">
            <div className="media-diagram-viewport">
              <Image
                src={src}
                alt={alt}
                className={`motion-reduce-transform media-diagram-img ${className}`}
                preload={priority}
                sizes={sizes}
              />
              <span aria-hidden="true" className="media-diagram-vignette" />
              {zoomBadge}
            </div>
          </div>
        ) : (
          <>
            <Image
              src={preview}
              alt={alt}
              className={`motion-reduce-transform ${surface === "paper" ? "paper " : ""}${className}`}
              preload={priority}
              sizes={sizes}
              unoptimized={preview.src.includes(".svg")}
            />
            {children}
            {zoomBadge}
          </>
        )}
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
