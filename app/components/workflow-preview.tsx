"use client";

import type { StaticImageData } from "next/image";
import { useState, type ReactNode } from "react";
import ProofViewer, { ZoomIcon } from "../proof-viewer";

export type WorkflowStage = {
  /** Short stage name, e.g. "AI 生成". */
  title: string;
  /** One short fact about the stage (two joined by " · "). It wraps only at spaces, so keep each Chinese phrase short. */
  detail: string;
};

type WorkflowPreviewProps = {
  /** Mono label in the header strip, beside the zoom badge. */
  label: string;
  stages: WorkflowStage[];
  /** The full diagram the stages summarize; the preview opens it in the viewer. */
  image: StaticImageData;
  /** Describes `image`; the button is announced as "放大檢視：<alt>". */
  alt: string;
  /** Figure caption. */
  children: ReactNode;
};

/** The zoom badge's magnifier inside running text ("點 🔍 看…"), named for screen readers. */
export function ZoomHint() {
  return (
    <>
      <span
        aria-hidden="true"
        className="mx-0.5 inline-flex h-5 w-5 items-center justify-center rounded-md border border-line-default bg-elevated align-[-0.3em] text-ink-secondary"
      >
        <ZoomIcon className="h-3.5 w-3.5" />
      </span>
      <span className="sr-only">放大鏡</span>
    </>
  );
}

/**
 * A dark, readable summary of a dense diagram: the stages as an ordered list (a row from sm up,
 * a compact column on phones). Like the other zoomable figures it is one button with a visible
 * badge, which opens the full diagram in the viewer. The button lies over the list instead of
 * wrapping it, because a button may not contain a list.
 */
export default function WorkflowPreview({ label, stages, image, alt, children }: WorkflowPreviewProps) {
  const [isOpen, setIsOpen] = useState(false);
  const last = stages.length - 1;

  return (
    <figure className="min-w-0">
      <div className="pressable-subtle group relative rounded-xl border border-line-subtle bg-cell shadow-[var(--shadow-card)] transition duration-150 ease-out hover:border-line-strong">
        {/* The header strip keeps the badge on its own line, clear of the stages. */}
        <div className="flex min-h-14 items-center border-b border-line-subtle py-2 pl-4 pr-14">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">{label}</p>
        </div>

        <ol className="grid gap-3 p-4 sm:grid-cols-4">
          {stages.map((stage, index) => (
            <li
              key={stage.title}
              className="relative grid min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2.5 sm:block"
            >
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-md border border-line-default bg-elevated px-1 font-mono text-xs font-medium tabular-nums text-ink-secondary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {index < last ? (
                  /* To the next stage: across the row from sm up. */
                  <span aria-hidden="true" className="hidden min-w-0 flex-1 items-center sm:flex">
                    <span className="h-px flex-1 bg-[var(--border-default)]" />
                    <svg
                      viewBox="0 0 8 10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="-ml-px h-2.5 w-2 shrink-0 text-[rgb(var(--accent)/0.85)]"
                    >
                      <path d="M2 1.5 6 5 2 8.5" />
                    </svg>
                  </span>
                ) : null}
              </div>
              {index < last ? (
                /* To the next stage: down the column on phones. */
                <span
                  aria-hidden="true"
                  className="absolute -bottom-3 left-3.5 top-7 w-px bg-[var(--border-default)] sm:hidden"
                />
              ) : null}
              {/* A detail wraps only at its spaces, never inside a Chinese phrase (break-keep), in even
                  halves (text-balance); a " · " stays at the end of the first line. Spans, not
                  paragraphs: the global `p { text-wrap: pretty }` would override text-balance. */}
              <div className="min-w-0 sm:mt-2.5">
                <span className="block text-sm font-semibold leading-6 text-ink">{stage.title}</span>
                <span className="block break-keep text-balance text-sm leading-6 text-ink-secondary sm:mt-0.5">
                  {stage.detail.replace(/ · /g, "\u00a0· ")}
                </span>
              </div>
            </li>
          ))}
        </ol>

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={`放大檢視：${alt}`}
          className="absolute inset-0 z-10 cursor-zoom-in rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent)/0.75)]"
        >
          {/* Same badge as LightboxImage, always visible so the preview reads as zoomable on touch screens too. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-line-default bg-[var(--bg-nav)] text-ink shadow-sm backdrop-blur-md transition duration-150 ease-out group-hover:border-[rgb(var(--accent)/0.65)] group-hover:bg-elevated group-hover:text-[rgb(var(--accent-strong))]"
          >
            <ZoomIcon className="h-5 w-5" />
          </span>
        </button>
      </div>

      <figcaption className="mt-2.5 text-sm leading-6 text-ink-muted">{children}</figcaption>

      {isOpen ? (
        <ProofViewer currentIndex={0} items={[{ title: alt, image, alt }]} onClose={() => setIsOpen(false)} />
      ) : null}
    </figure>
  );
}
