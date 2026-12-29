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
  /** The room above it and, for photos, the columns. Certificates and letters stand as proofGrid() says. */
  className?: string;
  /** The photos' frame, its shape above all, and the width each is drawn at. */
  photoClassName?: string;
  photoSizes?: string;
  titleClassName?: string;
  /** On a panel, where a card's corners are smaller than the panel's own. */
  nested?: boolean;
  /** A pair of certificates sharing a column beside the paper details. */
  compact?: boolean;
  amber?: boolean;
};

/**
 * The columns of certificates and letters, and the widths they are drawn at there. A certificate's
 * frame is 3:4 and a photo's 4:3, so side by side at 9:16 they are equally tall; from lg every
 * certificate is 20rem wide, and a photo takes the rest.
 */
function proofGrid(items: LightboxItem[], compact: boolean) {
  if (compact) {
    return { columns: "grid-cols-2", paperSizes: "(min-width: 1024px) 220px, calc(50vw - 58px)" };
  }
  if (items.length === 1) {
    return { columns: "sm:max-w-80", paperSizes: "(min-width: 640px) 290px, calc(100vw - 80px)" };
  }
  if (items.every((item) => item.paper)) {
    return {
      columns: "sm:grid-cols-2 lg:grid-cols-[20rem_20rem]",
      paperSizes: "(min-width: 1024px) 290px, (min-width: 640px) calc(50vw - 78px), calc(100vw - 80px)",
    };
  }
  return {
    columns: "sm:grid-cols-[minmax(0,9fr)_minmax(0,16fr)] lg:grid-cols-[20rem_minmax(0,1fr)]",
    paperSizes: "(min-width: 1024px) 290px, (min-width: 640px) calc(36vw - 72px), calc(100vw - 80px)",
    photoSizes: "(min-width: 1024px) 750px, (min-width: 640px) 60vw, calc(100vw - 42px)",
  };
}

/**
 * Images that open in the viewer, a card each. A certificate gets a 3:4 frame, just wider than an A4
 * page, so its mat is an even margin with no empty sides. A photo beside one is as tall as it is
 * from sm up, whatever the photo's own shape.
 */
export default function ImageLightboxGallery({
  items,
  actionLabel,
  className = "",
  photoClassName = "aspect-[4/3]",
  photoSizes,
  titleClassName,
  nested = false,
  compact = false,
  amber = false,
}: ImageLightboxGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const hasPaper = items.some((item) => item.paper);
  const proofs = hasPaper ? proofGrid(items, compact) : undefined;
  const titleClass = titleClassName ?? (hasPaper ? "text-sm font-semibold leading-[1.65] text-ink" : "card-title text-base md:text-lg");

  return (
    <>
      <div className={`grid ${proofs ? `gap-4 ${proofs.columns}` : ""} ${className}`}>
        {items.map((item, index) => (
          <div
            key={item.title}
            data-tone={amber ? "amber" : undefined}
            className={`pressable surface-card-interactive group relative flex h-full flex-col overflow-hidden text-left ${
              amber ? "hover:border-amber-300/45" : ""
            } ${nested ? "" : "rounded-2xl"}`}
          >
            <button
              type="button"
              onClick={() => setSelectedIndex(index)}
              data-gallery-trigger=""
              aria-label={`${actionLabel}：${item.title}`}
              className={`absolute inset-0 z-10 cursor-zoom-in -outline-offset-2 ${
                amber ? "outline-amber-300" : ""
              } ${nested ? "rounded-[var(--radius-card)]" : "rounded-2xl"}`}
            />
            {item.paper ? (
              <div className="paper-mat relative aspect-[3/4] w-full border-b border-line-subtle">
                {/* The page as large as its box allows, whichever way it is tighter. That follows from the
                    box and the page's shape, so its room is there before the file is. */}
                <div className="flex h-full w-full items-center justify-center [container-type:size]">
                  <Image
                    src={item.image}
                    alt={item.alt ?? item.title}
                    sizes={proofs?.paperSizes}
                    style={{ width: `min(100cqw, ${item.image.width / item.image.height} * 100cqh)` }}
                    className="paper h-auto rounded-md shadow-[var(--shadow-paper)] motion-safe:group-hover:scale-[1.02]"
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
                  sizes={proofs?.photoSizes ?? photoSizes}
                  className="absolute inset-0 h-full w-full object-cover transition duration-200 ease-out motion-safe:group-hover:scale-[1.02]"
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
                <h3 className={titleClass}>{item.title}</h3>
                {item.description ? (
                  <p className="mt-2 text-[15px] leading-7 text-ink-secondary md:text-base">{item.description}</p>
                ) : null}
              </div>
              <span className={`link-arrow shrink-0 ${item.description ? "mt-auto" : "ml-auto"}`}>
                {actionLabel} <Arrow />
              </span>
            </div>
          </div>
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
