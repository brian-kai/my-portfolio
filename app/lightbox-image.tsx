"use client";

import Image, { type StaticImageData } from "next/image";
import { useState, type ReactNode } from "react";
import Icon from "./components/icons";
import ProofViewer, { type ProofViewerItem } from "./viewer";

/** The magnifier on a picture that opens in the viewer: always visible, so that it reads as zoomable on touch screens too. */
export function ZoomBadge() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-line-default bg-[var(--bg-nav)] text-ink shadow-sm backdrop-blur-md transition duration-150 ease-out group-hover:border-[rgb(var(--accent)/0.65)] group-hover:bg-elevated group-hover:text-accent-strong group-focus-visible:border-[rgb(var(--accent)/0.65)] group-focus-visible:bg-elevated group-focus-visible:text-accent-strong group-has-[>button:focus-visible]:border-[rgb(var(--accent)/0.65)] group-has-[>button:focus-visible]:bg-elevated group-has-[>button:focus-visible]:text-accent-strong"
    >
      <Icon name="zoomIn" />
    </span>
  );
}

type ZoomButtonProps = {
  /** What the viewer shows. */
  items: ProofViewerItem[];
  alt: string;
  action?: string;
  className: string;
  children: ReactNode;
};

/** A button that opens a gallery in the viewer. */
export function ZoomButton({ items, alt, action = "放大檢視", className, children }: ZoomButtonProps) {
  const [index, setIndex] = useState<number | null>(null);
  return (
    <>
      <button type="button" onClick={() => setIndex(0)} aria-label={`${action}：${alt}`} className={`cursor-zoom-in ${className}`}>
        {children}
      </button>
      {index !== null ? <ProofViewer currentIndex={index} items={items} onIndexChange={setIndex} onClose={() => setIndex(null)} /> : null}
    </>
  );
}

const looks = {
  /** Fills a 4:3 frame. */
  photo: "aspect-[4/3] object-cover transition duration-200 ease-out motion-safe:group-hover:scale-[1.02]",
  /** A certificate, shown whole. */
  paper: "paper",
  /** A bright drawing, toned down and set in a frame (.media-diagram-*). */
  diagram: "media-diagram-img",
  /** A drawing made for the dark page. */
  plain: "",
};

type LightboxImageProps = {
  image: StaticImageData;
  /** Shown on the page in place of `image`, which the viewer opens. */
  preview?: StaticImageData;
  alt: string;
  look: keyof typeof looks;
  rounded?: string;
  priority?: boolean;
  /** Unless the image is an SVG, which comes in one size. */
  sizes?: string;
  /** Laid over the image on the page, or under it with a negative z-index. */
  children?: ReactNode;
};

/** An image that opens in the viewer when clicked. */
export default function LightboxImage({ image, preview = image, alt, look, rounded = "rounded-xl", priority, sizes, children }: LightboxImageProps) {
  const framed = look === "diagram";
  const picture = (
    <>
      <Image
        src={preview}
        alt={alt}
        className={`h-auto w-full ${looks[look]}`}
        preload={priority}
        fetchPriority={priority ? "high" : undefined}
        sizes={sizes}
        unoptimized={preview.src.includes(".svg")}
      />
      {children}
      {framed ? <span aria-hidden="true" className="media-diagram-vignette" /> : null}
      <ZoomBadge />
    </>
  );

  return (
    <ZoomButton
      items={[{ title: alt, image }]}
      alt={alt}
      className={`pressable-subtle group relative isolate block w-full transition duration-150 ease-out ${
        framed ? "rounded-[var(--radius-card)]" : `overflow-hidden ${rounded} ${look === "paper" ? "bg-white" : "bg-cell"}`
      }`}
    >
      {framed ? (
        <div className="media-diagram-frame">
          <div className="media-diagram-viewport">{picture}</div>
        </div>
      ) : (
        picture
      )}
    </ZoomButton>
  );
}
