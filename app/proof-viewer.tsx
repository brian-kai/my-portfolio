"use client";

import Image, { type StaticImageData } from "next/image";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isSafeHref } from "../lib/security";
import { MAX_ZOOM, ZOOM_STEP, clampZoom, fitWidth as fitWidthFor, openingZoom as openingZoomFor } from "../lib/ui";
import { Spinner } from "./components/ui-feedback";
import { useDialog } from "./use-dialog";

export type ProofViewerItem = {
  title: string;
  image: StaticImageData;
  alt?: string;
  originalHref?: string;
};

export type ProofViewerProps = {
  currentIndex: number;
  items: ProofViewerItem[];
  onClose: () => void;
  onIndexChange?: (index: number) => void;
};

/** Zoom is relative to "fit": at 1 the whole image is visible. */
const SWIPE_DISTANCE = 56;
const DRAG_THRESHOLD = 4;

const iconPaths = {
  prev: "M12.5 4.5 7 10l5.5 5.5",
  next: "M7.5 4.5 13 10l-5.5 5.5",
  zoomIn: "M13.2 13.2 17 17M9 6.6v4.8M6.6 9h4.8",
  zoomOut: "M13.2 13.2 17 17M6.6 9h4.8",
  fit: "M4 8V4h4M12 4h4v4M16 12v4h-4M8 16H4v-4",
  external: "M6.5 13.5 14 6m-6 0h6v6",
  close: "M5 5l10 10M15 5 5 15",
};

function Icon({ name }: { name: keyof typeof iconPaths }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-5 w-5"
    >
      {name === "zoomIn" || name === "zoomOut" ? <circle cx="9" cy="9" r="5.6" /> : null}
      <path d={iconPaths[name]} />
    </svg>
  );
}

const toolButtonClass =
  "btn btn-ghost btn-icon h-9 w-9 min-h-9 rounded-lg border-transparent bg-transparent text-ink-secondary shadow-none hover:border-line-default hover:bg-surface-hover hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed";

const kbdClass =
  "inline-flex items-center justify-center rounded border border-line-default bg-elevated px-1.5 py-0.5 font-mono text-xs font-medium text-ink shadow-[inset_0_-1px_0_rgb(255_255_255/0.06)]";

/** Full-screen image viewer, mounted while open. */
export default function ProofViewer({ currentIndex, items, onClose, onIndexChange }: ProofViewerProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const currentIndexRef = useRef(currentIndex);
  const hasMultipleItemsRef = useRef(false);
  const itemCountRef = useRef(items.length);
  const onIndexChangeRef = useRef(onIndexChange);
  const openingZoomRef = useRef(1);
  /** Point of the image (0–1 on each axis) to keep centred across the next zoom change. */
  const anchorRef = useRef<{ x: number; y: number } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
    didDrag: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  /**
   * Room available to the image inside the stage, measured so zoom can be relative to "fit", and
   * the image's frame (its padding and border on each side), which takes some of that room.
   */
  const [stage, setStage] = useState<{ width: number; height: number; inset: number } | null>(null);
  /** null = the opening zoom for the current image. */
  const [zoom, setZoom] = useState<number | null>(null);
  const [panned, setPanned] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const activeItem = items[currentIndex];
  const activeSrc = activeItem?.image.src ?? null;
  const isImageLoading = Boolean(activeSrc) && loadedSrc !== activeSrc;
  const hasMultipleItems = items.length > 1;
  const originalHref = activeItem?.originalHref ?? activeItem?.image.src;
  const safeOriginalHref = originalHref && isSafeHref(originalHref) ? originalHref : null;
  const pageLabel = hasMultipleItems ? `${currentIndex + 1} / ${items.length}` : null;

  const ratio = activeItem ? activeItem.image.width / activeItem.image.height : 1;
  const fitWidth = stage ? fitWidthFor(stage, ratio, stage.inset) : null;
  // Fitting a wide diagram to a phone's width leaves it smaller than it was on the page,
  // so on narrow screens it opens filling the height and pans sideways instead.
  const openingZoom = stage ? openingZoomFor(stage, ratio, stage.inset) : 1;
  const activeZoom = zoom ?? openingZoom;
  const activelyDragging = isDragging && activeZoom > 1;
  /** The picture's own width; its frame adds `stage.inset` on each side. */
  const imageWidth = fitWidth ? Math.round(fitWidth * activeZoom) : null;
  const frameWidth = stage && imageWidth ? imageWidth + 2 * stage.inset : null;
  const overflowsSideways = Boolean(stage && frameWidth && frameWidth > stage.width + 1);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
    hasMultipleItemsRef.current = hasMultipleItems;
    itemCountRef.current = items.length;
    onIndexChangeRef.current = onIndexChange;
    openingZoomRef.current = openingZoom;
  }, [currentIndex, hasMultipleItems, items.length, onIndexChange, openingZoom]);

  useEffect(() => {
    const img = imageRef.current;
    if (!activeSrc || !img?.complete || img.naturalWidth === 0) return;
    const frame = window.requestAnimationFrame(() => {
      setLoadedSrc((current) => (current === activeSrc ? current : activeSrc));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeSrc]);

  const moveTo = useCallback((direction: -1 | 1) => {
    if (!hasMultipleItemsRef.current) {
      return;
    }

    const itemCount = itemCountRef.current;
    const nextIndex = (currentIndexRef.current + direction + itemCount) % itemCount;
    onIndexChangeRef.current?.(nextIndex);
    anchorRef.current = null;
    dragRef.current = null;
    setIsDragging(false);
    setZoom(null);
    setPanned(false);
  }, []);

  /** Remember what is at the centre of the view, so zooming keeps it there. */
  const rememberCentre = useCallback(() => {
    const element = stageRef.current;
    if (!element) return;
    anchorRef.current = {
      x: (element.scrollLeft + element.clientWidth / 2) / element.scrollWidth,
      y: (element.scrollTop + element.clientHeight / 2) / element.scrollHeight,
    };
  }, []);

  const zoomBy = useCallback(
    (factor: number) => {
      rememberCentre();
      setZoom((current) => clampZoom((current ?? openingZoomRef.current) * factor));
    },
    [rememberCentre],
  );

  const fitToScreen = useCallback(() => {
    anchorRef.current = null;
    dragRef.current = null;
    setIsDragging(false);
    setZoom(1);
  }, []);

  /** Tapping the image switches between the whole image and a readable close-up. */
  const toggleZoom = () => {
    if (activeZoom > 1) {
      fitToScreen();
      return;
    }
    rememberCentre();
    setZoom(openingZoom > 1 ? openingZoom : 2);
  };

  // Measure the stage; ResizeObserver reports once on observe and again on every resize.
  useLayoutEffect(() => {
    const element = stageRef.current;
    if (!element) return;

    const observer = new ResizeObserver(() => {
      const style = window.getComputedStyle(element);
      const width = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const height = element.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      // The frame is the image's own padding and border, the same on every side and for every image.
      const frame = imageRef.current ? window.getComputedStyle(imageRef.current) : null;
      const inset = frame ? parseFloat(frame.paddingLeft) + parseFloat(frame.borderLeftWidth) : 0;
      setStage((current) =>
        current && current.width === width && current.height === height && current.inset === inset
          ? current
          : { width, height, inset },
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // After the image changes size or is swapped, restore the remembered centre (or the top-left).
  useLayoutEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const anchor = anchorRef.current;
    element.scrollLeft = anchor ? anchor.x * element.scrollWidth - element.clientWidth / 2 : 0;
    element.scrollTop = anchor ? anchor.y * element.scrollHeight - element.clientHeight / 2 : 0;
  }, [imageWidth, currentIndex]);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;

    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      if (event.deltaY === 0) return;
      const step = Math.abs(event.deltaY) < 25 ? 1.12 : ZOOM_STEP;
      zoomBy(event.deltaY < 0 ? step : 1 / step);
    };

    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, [zoomBy]);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      const element = stageRef.current;
      if (!drag || !element) return;

      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;
      if (!drag.didDrag && Math.hypot(deltaX, deltaY) > DRAG_THRESHOLD) {
        drag.didDrag = true;
        setIsDragging(true);
        setPanned(true);
      }

      if (drag.didDrag) {
        element.scrollLeft = drag.scrollLeft - deltaX;
        element.scrollTop = drag.scrollTop - deltaY;
      }
    };

    const endDrag = () => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      setIsDragging(false);
      if (drag.didDrag) {
        suppressNextClickRef.current = true;
        window.requestAnimationFrame(() => {
          suppressNextClickRef.current = false;
        });
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    window.addEventListener("blur", endDrag);

    return () => {
      dragRef.current = null;
      suppressNextClickRef.current = false;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("blur", endDrag);
    };
  }, []);

  const keys = useMemo(
    () => ({
      ArrowLeft: () => moveTo(-1),
      ArrowRight: () => moveTo(1),
      "+": () => zoomBy(ZOOM_STEP),
      "=": () => zoomBy(ZOOM_STEP),
      "-": () => zoomBy(1 / ZOOM_STEP),
      "0": fitToScreen,
    }),
    [fitToScreen, moveTo, zoomBy],
  );
  useDialog({ dialog: dialogRef, initialFocus: closeButtonRef, onClose, keys });

  if (!activeItem) {
    return null;
  }

  const handleStagePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activeZoom <= 1 || event.pointerType !== "mouse" || event.button !== 0) {
      return;
    }

    const element = stageRef.current;
    if (!element) return;

    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: element.scrollLeft,
      scrollTop: element.scrollTop,
      didDrag: false,
    };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    // A sideways swipe changes image, but only while there is nothing to pan.
    if (!start || overflowsSideways || event.changedTouches.length !== 1) return;
    const deltaX = event.changedTouches[0].clientX - start.x;
    const deltaY = event.changedTouches[0].clientY - start.y;
    if (Math.abs(deltaX) < SWIPE_DISTANCE || Math.abs(deltaX) < Math.abs(deltaY) * 1.5) return;
    moveTo(deltaX < 0 ? 1 : -1);
  };

  return createPortal(
    <div
      className="z-modal fixed inset-x-0 top-0 flex h-dvh bg-[var(--bg-overlay)] p-2 backdrop-blur-sm sm:p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={activeItem.title}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="mx-auto flex h-full w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-line-default bg-surface shadow-[var(--shadow-modal)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line-subtle bg-subtle/85 px-3 py-2.5 sm:px-5 sm:py-3">
          <div className="min-w-0 flex-1 basis-48">
            <div className="flex items-center gap-2">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
                Proof viewer
              </p>
              {pageLabel ? (
                <span className="inline-flex items-center rounded-md border border-line-subtle bg-elevated px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-ink-secondary">
                  {pageLabel}
                </span>
              ) : null}
            </div>
            {/* Up to two lines (balanced by the global heading rule, which `truncate` could not override), then an ellipsis. */}
            <h2 className="mt-0.5 line-clamp-2 text-sm font-semibold tracking-tight text-ink sm:text-base md:text-lg">
              {activeItem.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line-default bg-elevated p-1">
            {hasMultipleItems ? (
              <>
                <button
                  type="button"
                  onClick={() => moveTo(-1)}
                  className={toolButtonClass}
                  aria-label="上一張"
                  title="上一張（←）"
                >
                  <Icon name="prev" />
                </button>
                <button
                  type="button"
                  onClick={() => moveTo(1)}
                  className={toolButtonClass}
                  aria-label="下一張"
                  title="下一張（→）"
                >
                  <Icon name="next" />
                </button>
                <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-[var(--border-default)]" />
              </>
            ) : null}

            <button
              type="button"
              onClick={() => zoomBy(1 / ZOOM_STEP)}
              disabled={activeZoom <= 1}
              className={toolButtonClass}
              aria-label="縮小"
              title="縮小（-）"
            >
              <Icon name="zoomOut" />
            </button>
            <span
              className="inline-flex h-9 min-w-[3.5rem] items-center justify-center rounded-lg border border-line-subtle bg-surface px-2.5 font-mono text-xs font-medium tabular-nums text-ink"
              aria-label={`目前縮放比例 ${Math.round(activeZoom * 100)}%`}
            >
              {Math.round(activeZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => zoomBy(ZOOM_STEP)}
              disabled={activeZoom >= MAX_ZOOM}
              className={toolButtonClass}
              aria-label="放大"
              title="放大（+）"
            >
              <Icon name="zoomIn" />
            </button>
            <button
              type="button"
              onClick={fitToScreen}
              className={toolButtonClass}
              aria-label="符合畫面"
              title="符合畫面（0）"
            >
              <Icon name="fit" />
            </button>
            {safeOriginalHref ? (
              <a
                href={safeOriginalHref}
                target="_blank"
                rel="noopener noreferrer"
                className={toolButtonClass}
                aria-label="在新分頁開啟原檔"
                title="開啟原檔"
              >
                <Icon name="external" />
              </a>
            ) : null}
            <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-[var(--border-default)]" />
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className="btn btn-secondary btn-icon h-9 w-9 min-h-9 rounded-lg"
              aria-label="關閉"
              title="關閉（Esc）"
            >
              <Icon name="close" />
            </button>
          </div>
        </div>

        <div className="relative flex min-h-0 flex-1 bg-canvas/70">
          {isImageLoading ? (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <div className="rounded-xl border border-line-default bg-surface/90 px-4 py-2.5 shadow-[var(--shadow-panel)] backdrop-blur-md">
                <Spinner label="載入圖片中…" />
              </div>
            </div>
          ) : null}

          {/* Clicking the empty area around the image closes the viewer, like the backdrop does. */}
          <div
            ref={stageRef}
            className={`flex min-h-0 flex-1 overflow-auto overscroll-contain p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[rgb(var(--accent)/0.75)] sm:p-4 ${
              activelyDragging ? "cursor-grabbing" : ""
            }`}
            // Larger than the stage, the image can be panned from the keyboard too: Tab reaches the
            // stage, and there the arrow keys scroll it, as they do in any page, instead of changing
            // image (useDialog's listener is further up, on the window). A mouse drags, and leaves the
            // focus, and the arrow keys, where they were.
            {...(activeZoom > 1 ? { tabIndex: 0, role: "group", "aria-label": "放大後的圖片，可用方向鍵平移" } : {})}
            onKeyDown={(event) => {
              if (activeZoom > 1 && event.key.startsWith("Arrow")) event.stopPropagation();
            }}
            onMouseDown={(event) => event.preventDefault()}
            onPointerDown={handleStagePointerDown}
            onClick={(event) => {
              if (suppressNextClickRef.current) {
                suppressNextClickRef.current = false;
                return;
              }
              if (event.target === event.currentTarget) onClose();
            }}
            onScroll={() => {
              if (!panned) setPanned(true);
            }}
            onTouchStart={(event) => {
              touchStartRef.current =
                event.touches.length === 1
                  ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
                  : null;
            }}
            onTouchEnd={handleTouchEnd}
          >
            <Image
              key={activeItem.image.src}
              ref={imageRef}
              src={activeItem.image}
              alt={activeItem.alt ?? activeItem.title}
              draggable={false}
              onLoad={() => setLoadedSrc(activeItem.image.src)}
              onError={() => setLoadedSrc(activeItem.image.src)}
              onDragStart={(event) => event.preventDefault()}
              onClick={() => {
                if (suppressNextClickRef.current) {
                  suppressNextClickRef.current = false;
                  return;
                }
                toggleZoom();
              }}
              // A frame, so a bright image does not sit straight on the near-black dialog: a mat of a
              // quarter white over the dialog (a step between its darkness and white paper, in either
              // theme), rounded, with a hairline border. Its padding and border lie inside the width
              // set here, so the fit maths count them (stage.inset).
              className={`m-auto block h-auto max-w-none shrink-0 select-none rounded-lg border border-line-default bg-white/25 p-2 ${
                activeZoom > 1
                  ? activelyDragging
                    ? "cursor-grabbing"
                    : "cursor-grab"
                  : "cursor-zoom-in"
              }`}
              // Until the stage is measured, plain CSS keeps the image inside it.
              style={frameWidth ? { width: frameWidth } : { width: "auto", maxWidth: "100%", maxHeight: "100%" }}
              sizes={imageWidth ? `${imageWidth}px` : "100vw"}
            />
          </div>

          {overflowsSideways && !panned ? (
            <p className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full border border-line-default bg-elevated/95 px-3.5 py-1.5 text-sm font-semibold text-ink shadow-md sm:hidden">
              ← 左右滑動查看全圖 →
            </p>
          ) : null}
        </div>

        <div className="hidden flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-line-subtle bg-subtle/85 px-4 py-2 text-sm text-ink-muted md:flex">
          {hasMultipleItems ? (
            <span className="inline-flex items-center gap-1.5">
              <kbd className={kbdClass}>←</kbd>
              <kbd className={kbdClass}>→</kbd>
              切換
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <kbd className={kbdClass}>+</kbd>
            <kbd className={kbdClass}>-</kbd>
            縮放
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className={kbdClass}>0</kbd>
            符合畫面
          </span>
          <span>拖曳平移</span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className={kbdClass}>Esc</kbd>
            關閉
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
