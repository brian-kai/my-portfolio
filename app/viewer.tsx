"use client";

import { lazy, Suspense, useRef } from "react";
import { createPortal } from "react-dom";
import Icon from "./components/icons";
import Spinner from "./components/spinner";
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
      <div className="surface-panel flex items-center gap-4 px-5 py-3" onClick={(event) => event.stopPropagation()}>
        <Spinner label="載入圖片中…" />
        <button type="button" ref={close} onClick={onClose} className="btn btn-secondary">
          關閉
        </button>
      </div>
    </div>,
    document.body,
  );
}

/**
 * The magnifier in the corner of a card's image while the card is hovered or focused. The card says
 * in words that it opens (查看, 放大查看), on touch screens too, so this only confirms it.
 */
export function ZoomCue() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-2.5 top-2.5 flex h-8 w-8 motion-safe:scale-90 items-center justify-center rounded-lg border border-[rgb(var(--accent)/0.6)] bg-[var(--bg-nav)] text-accent-strong opacity-0 shadow-sm backdrop-blur-md transition duration-150 ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 group-has-[>button:focus-visible]:scale-100 group-has-[>button:focus-visible]:opacity-100"
    >
      <Icon name="zoomIn" className="h-4 w-4" />
    </span>
  );
}
