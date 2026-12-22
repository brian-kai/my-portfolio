"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import Arrow from "./arrow-icon";
import ProofViewer, { ZoomCue, type ProofViewerItem } from "./viewer";

type LightboxItem = ProofViewerItem & {
  /** A certificate or letter, shown whole on its mat; anything else is a photo, which fills its frame. */
  paper?: boolean;
  /** Text under the title, as a node: its line breaks are set on the server (app/components/words.tsx). */
  description?: ReactNode;
};

type ImageLightboxGalleryProps = {
  items: LightboxItem[];
  /** The card's one visible cue that it opens, e.g. "放大照片". */
  actionLabel: string;
  gridClassName: string;
  /** The photos' frame, its shape above all, and the `sizes` they load at. */
  photoClassName?: string;
  photoSizes?: string;
  cardClassName?: string;
  titleClassName?: string;
  variant: "emerald" | "amber";
};

const variantClasses = {
  emerald: "focus-visible:outline-[rgb(var(--accent))] hover:border-line-strong",
  amber: "focus-visible:outline-amber-300 hover:border-amber-300/45",
};

/**
 * Images that open in the viewer, a card each. A certificate gets a 3:4 frame, just wider than an A4
 * page, so its mat is an even margin with no empty sides. A photo beside one is as tall as it is
 * from sm up, whatever the photo's own shape.
 */
export default function ImageLightboxGallery({
  items,
  actionLabel,
  gridClassName,
  photoClassName = "aspect-[4/3]",
  photoSizes,
  cardClassName = "rounded-2xl",
  titleClassName = "text-base font-semibold tracking-tight text-ink md:text-lg",
  variant,
}: ImageLightboxGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const hasPaper = items.some((item) => item.paper);

  return (
    <>
      <div className={gridClassName}>
        {items.map((item, index) => (
          <button
            key={item.title}
            type="button"
            onClick={() => setSelectedIndex(index)}
            data-tone={variant === "amber" ? "amber" : undefined}
            className={`pressable motion-reduce-transform surface-card-interactive group flex h-full cursor-zoom-in flex-col overflow-hidden text-left ${variantClasses[variant]} ${cardClassName}`}
          >
            {item.paper ? (
              <div className="paper-mat relative aspect-[3/4] w-full border-b border-line-subtle">
                {/* The page as large as its box allows, whichever way it is tighter. That follows from the
                    box and the page's shape, so its room is there before the file is. */}
                <div className="absolute inset-3 flex items-center justify-center [container-type:size] md:inset-3.5">
                  <Image
                    src={item.image}
                    alt={item.alt ?? item.title}
                    sizes="(min-width: 1024px) 290px, (min-width: 640px) 46vw, 83vw"
                    style={{ width: `min(100cqw, ${item.image.width / item.image.height} * 100cqh)` }}
                    className="paper motion-reduce-transform h-auto rounded-md shadow-[0_8px_24px_rgb(0_0_0/0.32)] motion-safe:group-hover:scale-[1.02]"
                  />
                </div>
                <ZoomCue />
              </div>
            ) : (
              <div
                className={`relative w-full overflow-hidden border-b border-line-subtle bg-cell ${
                  hasPaper ? "aspect-[4/3] sm:aspect-auto sm:flex-1" : photoClassName
                }`}
              >
                <Image
                  src={item.image}
                  alt={item.alt ?? item.title}
                  sizes={photoSizes}
                  className="motion-reduce-transform absolute inset-0 h-full w-full object-cover transition duration-200 ease-out motion-safe:group-hover:scale-[1.02]"
                />
                <ZoomCue />
              </div>
            )}

            <div
              className={`flex w-full gap-x-4 p-4 md:p-5 ${item.paper || !hasPaper ? "flex-1" : ""} ${
                item.description ? "flex-col gap-y-5" : "flex-wrap items-end justify-between gap-y-1"
              }`}
            >
              <div className="min-w-0">
                <h3 className={titleClassName}>{item.title}</h3>
                {item.description ? (
                  <p className="mt-2 text-[15px] leading-7 text-ink-secondary md:text-base">{item.description}</p>
                ) : null}
              </div>
              <span className={`link-arrow shrink-0 ${item.description ? "mt-auto" : "ml-auto"}`}>
                {actionLabel} <Arrow />
              </span>
            </div>
          </button>
        ))}
      </div>

      {selectedIndex !== null ? (
        <ProofViewer
          currentIndex={selectedIndex}
          items={items}
          onClose={() => setSelectedIndex(null)}
          onIndexChange={setSelectedIndex}
        />
      ) : null}
    </>
  );
}
