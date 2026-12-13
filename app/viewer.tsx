"use client";

import { lazy, Suspense, useRef } from "react";
import { createPortal } from "react-dom";
import { Spinner } from "./components/ui-feedback";
import type { ProofViewerProps } from "./proof-viewer";
import { useDialog } from "./use-dialog";

export type { ProofViewerItem } from "./proof-viewer";

const ProofViewer = lazy(() => import("./proof-viewer"));

export default function Viewer(props: ProofViewerProps) {
  return (
    <Suspense fallback={<Pending onClose={props.onClose} />}>
      <ProofViewer {...props} />
    </Suspense>
  );
}

// Even on a slow first download, Escape cancels the request to open the viewer
// without clearing a pinned skill. Both states use the same focus/scroll cleanup.
function Pending({ onClose }: Pick<ProofViewerProps, "onClose">) {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useDialog({ dialog, initialFocus: close, onClose });
  return createPortal(
    <div ref={dialog} role="dialog" aria-modal="true" aria-label="載入圖片中…"
      className="z-modal fixed inset-0 grid place-items-center bg-[var(--bg-overlay)] backdrop-blur-sm"
      onClick={onClose}>
      <button type="button" ref={close} className="btn btn-secondary" aria-label="關閉">
        <Spinner label="載入圖片中…" />
      </button>
    </div>,
    document.body,
  );
}

/** The magnifier on images that open in the viewer. */
export function ZoomIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="9" cy="9" r="5.6" />
      <path d="M13.2 13.2 17 17M9 6.6v4.8M6.6 9h4.8" />
    </svg>
  );
}
