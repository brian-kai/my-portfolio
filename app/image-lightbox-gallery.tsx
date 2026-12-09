"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import ProofViewer, { ZoomIcon, type ProofViewerItem } from "./proof-viewer";

type LightboxItem = {
  title: string;
  image: StaticImageData;
  alt?: string;
  description?: string;
  originalHref?: string;
};

type ImageLightboxGalleryProps = {
  items: LightboxItem[];
  actionLabel?: string;
  cardClassName?: string;
  gridClassName: string;
  imageClassName: string;
  imageSizes: string;
  imageWrapperClassName: string;
  showDescription?: boolean;
  showTitle?: boolean;
  titleClassName?: string;
  variant: "emerald" | "amber";
};

const variantClasses = {
  emerald: {
    focus: "focus-visible:outline-[rgb(var(--accent))]",
    hoverBorder: "hover:border-line-strong",
    zoomHover: "group-hover:border-[rgb(var(--accent)/0.65)] group-hover:text-[rgb(var(--accent-strong))]",
  },
  amber: {
    focus: "focus-visible:outline-amber-300",
    hoverBorder: "hover:border-amber-300/45",
    zoomHover: "group-hover:border-amber-300/65 group-hover:text-amber-200",
  },
};

export default function ImageLightboxGallery({
  items,
  actionLabel,
  cardClassName,
  gridClassName,
  imageClassName,
  imageSizes,
  imageWrapperClassName,
  showDescription = false,
  showTitle = false,
  titleClassName = "text-lg font-semibold tracking-tight text-ink md:text-xl",
  variant,
}: ImageLightboxGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const styles = variantClasses[variant];
  const interactiveCardClassName = "pressable motion-reduce-transform cursor-zoom-in";
  const normalizedImageClassName = imageClassName.replace(/\bduration-300\b/g, "duration-200 ease-out");
  const viewerItems: ProofViewerItem[] = items.map((item) => ({
    title: item.title,
    image: item.image,
    alt: item.alt,
    originalHref: item.originalHref,
  }));

  return (
    <>
      <div className={gridClassName}>
        {items.map((item, index) => (
          <button
            key={item.title}
            type="button"
            onClick={() => setSelectedIndex(index)}
            aria-label={showTitle || showDescription || actionLabel ? undefined : `放大檢視：${item.title}`}
            data-tone={variant === "amber" ? "amber" : undefined}
            className={
              cardClassName
                ? `${interactiveCardClassName} ${cardClassName}`
                : `${interactiveCardClassName} surface-card-interactive group flex h-full flex-col overflow-hidden rounded-2xl text-left ${styles.hoverBorder} ${styles.focus}`
            }
          >
            <div className={`relative overflow-hidden ${imageWrapperClassName}`}>
              <Image
                src={item.image}
                alt={item.alt ?? item.title}
                className={`motion-reduce-transform transition duration-200 ease-out ${normalizedImageClassName}`}
                preload={index === 0}
                sizes={imageSizes}
              />
              {/* Subtle zoom badge so gallery items read as zoomable without hovering. */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-line-default bg-[var(--bg-nav)] text-ink shadow-sm backdrop-blur-md transition duration-150 ease-out group-hover:bg-elevated ${styles.zoomHover}`}
              >
                <ZoomIcon className="h-4 w-4" />
              </span>
            </div>

            {showTitle || showDescription || actionLabel ? (
              <div className="flex flex-1 flex-col border-t border-line-subtle p-4 md:p-5">
                {showTitle ? (
                  <h3
                    className={`${titleClassName} ${
                      actionLabel && !showDescription ? "mb-6" : ""
                    }`}
                  >
                    {item.title}
                  </h3>
                ) : null}

                {showDescription && item.description ? (
                  <p className="mb-6 mt-2 text-[15px] leading-7 text-ink-secondary md:text-base">
                    {item.description}
                  </p>
                ) : null}

                {actionLabel ? (
                  <div
                    className="btn btn-secondary btn-sm btn-in-card mt-auto w-fit rounded-xl"
                  >
                    {actionLabel}
                  </div>
                ) : null}
              </div>
            ) : null}
          </button>
        ))}
      </div>

      {selectedIndex !== null ? (
        <ProofViewer
          currentIndex={selectedIndex}
          items={viewerItems}
          onClose={() => setSelectedIndex(null)}
          onIndexChange={setSelectedIndex}
        />
      ) : null}
    </>
  );
}
