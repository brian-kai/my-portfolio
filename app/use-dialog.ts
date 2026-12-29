import { useEffect, useRef, type RefObject } from "react";

const focusableSelector =
  "a[href],area[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]):not([type='hidden']),select:not([disabled]),summary,[tabindex]:not([tabindex='-1'])";

function isVisibleFocusable(element: HTMLElement): boolean {
  if (element.hasAttribute("disabled") || element.closest("[disabled], [inert], [hidden]")) {
    return false;
  }
  if (element.getClientRects().length === 0) {
    return false;
  }
  const style = window.getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden";
}

/**
 * Modal behaviour shared by the menu drawer and the image viewer, while `open`: the page behind
 * neither scrolls nor moves, focus starts on `initialFocus` and cannot Tab out of `dialog`, Escape
 * calls `onClose`, `keys` maps other keys to actions, and on close focus goes back to `returnFocus`
 * (by default, whatever had it when the dialog opened).
 */
export function useDialog({
  open = true,
  dialog,
  initialFocus,
  returnFocus,
  onClose,
  keys,
}: {
  open?: boolean;
  dialog: RefObject<HTMLElement | null>;
  initialFocus: RefObject<HTMLElement | null>;
  returnFocus?: RefObject<HTMLElement | null>;
  onClose: () => void;
  keys?: Record<string, () => void>;
}) {
  const onCloseRef = useRef(onClose);
  const keysRef = useRef(keys);

  useEffect(() => {
    onCloseRef.current = onClose;
    keysRef.current = keys;
  }, [onClose, keys]);

  useEffect(() => {
    if (!open) return;

    const returnTo = returnFocus
      ? returnFocus.current
      : document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // For each frame of an animation behind it, the browser would blur the whole window again.
    const moving = document.getAnimations().filter(({ effect, playState }) => {
      const target = effect instanceof KeyframeEffect ? effect.target : null;
      return playState === "running" && effect?.getTiming().iterations === Infinity && !dialog.current?.contains(target);
    });
    for (const animation of moving) animation.pause();
    const focusFrame = window.requestAnimationFrame(() => initialFocus.current?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      // While an input method composes (typing Chinese, say), its keys are its own: its Escape ends
      // the composition, not the dialog.
      if (event.isComposing) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      const activeKeys = keysRef.current;
      const target = event.target;
      const isEditing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable);

      if (
        !isEditing &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        activeKeys &&
        Object.hasOwn(activeKeys, event.key)
      ) {
        event.preventDefault();
        activeKeys[event.key]();
        return;
      }

      if (event.key !== "Tab") return;

      const container = dialog.current;
      const focusable = Array.from(container?.querySelectorAll<HTMLElement>(focusableSelector) ?? []).filter(
        isVisibleFocusable,
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const inside = Boolean(container && active instanceof Node && container.contains(active) && active !== container);

      if (!inside) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      for (const animation of moving) animation.play();
      window.removeEventListener("keydown", handleKeyDown);
      if (returnTo && returnTo.isConnected) {
        returnTo.focus();
      }
    };
  }, [open, dialog, initialFocus, returnFocus]);
}
