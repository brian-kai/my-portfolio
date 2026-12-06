"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import ProofViewer, { type ProofViewerItem } from "./proof-viewer";

type LightboxItem = {
  title: string;
  image: StaticImageData;
  alt?: string;
  description?: string;
  originalHref?: string;
  details?: {
    label: string;
    value: string;
    highlight?: boolean;
  }[];
};

type ImageLightboxGalleryProps = {
  items: LightboxItem[];
  actionLabel?: string;
  cardClassName?: string;
  gridClassName?: string;
  imageClassName?: string;
  imageSizes?: string;
  imageWrapperClassName?: string;
  showDescription?: boolean;
  showTitle?: boolean;
  titleClassName?: string;
  variant?: "cyan" | "emerald" | "amber";
};

const variantClasses = {
  cyan: {
    focus: "focus-visible:ring-cyan-300/70",
    hoverBorder: "hover:border-cyan-300/40",
  },
  emerald: {
    focus: "focus-visible:ring-emerald-300/70",
    hoverBorder: "hover:border-emerald-300/40",
  },
  amber: {
    focus: "focus-visible:ring-amber-200/70",
    hoverBorder: "hover:border-amber-200/40",
  },
};

export default function ImageLightboxGallery({
  items,
  actionLabel,
  cardClassName,
  gridClassName = "grid gap-6",
  imageClassName = "w-full object-contain",
  imageSizes = "100vw",
  imageWrapperClassName = "",
  showDescription = false,
  showTitle = false,
  titleClassName = "text-lg font-semibold md:text-xl",
  variant = "cyan",
}: ImageLightboxGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const styles = variantClasses[variant];
  const interactiveCardClassName = "pressable motion-reduce-transform";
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
            className={
              cardClassName
                ? `${interactiveCardClassName} ${cardClassName}`
                : `${interactiveCardClassName} surface-card-interactive group flex h-full flex-col overflow-hidden rounded-2xl text-left focus:outline-none focus-visible:ring-2 ${styles.hoverBorder} ${styles.focus}`
            }
          >
            <div className={`relative overflow-hidden ${imageWrapperClassName}`}>
              <Image
                src={item.image}
                alt={item.alt ?? item.title}
                className={`motion-reduce-transform ${imageClassName}`}
                priority={index === 0}
                sizes={imageSizes}
              />
              {/* Subtle zoom badge so gallery items read as zoomable without hovering. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-[#070a0d]/80 text-white shadow-[0_8px_20px_rgba(0,0,0,0.45)] ring-1 ring-black/25 backdrop-blur-md transition group-hover:border-[rgb(var(--accent)/0.75)] group-hover:bg-[#070a0d]/95 group-hover:text-[rgb(var(--accent))]"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <circle cx="9" cy="9" r="5.6" />
                  <path d="M13.2 13.2 17 17M9 6.6v4.8M6.6 9h4.8" />
                </svg>
              </span>
            </div>

            {showTitle || showDescription || item.details || actionLabel ? (
              <div className="flex flex-1 flex-col border-t border-white/10 p-4 md:p-5">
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
                  <p className="mb-6 mt-2 text-[15px] leading-7 text-slate-300 md:text-base">
                    {item.description}
                  </p>
                ) : null}

                {item.details ? (
                  <dl className="mb-6 grid gap-3">
                    {item.details.map((detail) => (
                      <div
                        key={detail.label}
                        className={`rounded-xl border px-4 py-3 ${
                          detail.highlight
                            ? "border-emerald-300/45 bg-emerald-300/[0.12]"
                            : "border-white/10 bg-white/[0.045]"
                        }`}
                      >
                        <dt className="text-xs font-semibold text-slate-400">
                          {detail.label}
                        </dt>
                        <dd
                          className={`mt-1 font-bold ${
                            detail.highlight
                              ? "text-emerald-100"
                              : "text-slate-100"
                          }`}
                        >
                          {detail.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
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
          isOpen
          items={viewerItems}
          onClose={() => setSelectedIndex(null)}
          onIndexChange={setSelectedIndex}
        />
      ) : null}
    </>
  );
}
