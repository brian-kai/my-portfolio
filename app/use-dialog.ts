import { useEffect, type RefObject } from "react";

const focusableSelector =
  "a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex='-1'])";

/**
 * Modal behaviour shared by the menu drawer and the image viewer, while `open`: the page behind
 * does not scroll, focus starts on `initialFocus` and cannot Tab out of `dialog`, Escape calls
 * `onClose`, `keys` maps other keys to actions, and on close focus goes back to `returnFocus` (by
 * default, whatever had it when the dialog opened).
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
  useEffect(() => {
    if (!open) return;

    const returnTo = returnFocus ? returnFocus.current : (document.activeElement as HTMLElement | null);
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => initialFocus.current?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      const action = event.key === "Escape" ? onClose : keys && Object.hasOwn(keys, event.key) ? keys[event.key] : null;
      if (action) {
        event.preventDefault();
        action();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = Array.from(dialog.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? []).filter(
        (element) => !element.hasAttribute("disabled"),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
      returnTo?.focus();
    };
  }, [open, dialog, initialFocus, returnFocus, onClose, keys]);
}
