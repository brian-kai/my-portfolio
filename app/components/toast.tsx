"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Icon from "./icons";

type Toast = { message: string; tone: keyof typeof tones };

const MAX_TOASTS = 3;
const TOAST_DURATION_MS = 2800;

const tones = {
  success: {
    border: "border-[rgb(var(--status-success)/0.3)]",
    icon: "text-[var(--status-success-text)]",
    dot: "bg-[rgb(var(--status-success))]",
  },
  error: {
    border: "border-[rgb(var(--status-error)/0.34)]",
    icon: "text-[var(--status-error-text)]",
    dot: "bg-[rgb(var(--status-error))]",
  },
};

const ToastContext = createContext<(toast: Toast) => void>(() => {});

/** Shows a toast in the corner of the window. */
export const useToast = () => useContext(ToastContext);

function ToastCard({ id, message, tone, dismiss }: Toast & { id: number; dismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(dismiss, TOAST_DURATION_MS, id);
    return () => window.clearTimeout(timer);
  }, [dismiss, id]);

  const { border, icon, dot } = tones[tone];
  return (
    <div
      className={`pointer-events-auto flex items-center gap-3 rounded-xl border bg-elevated/95 px-3.5 py-3 shadow-[var(--shadow-modal)] backdrop-blur-md ${border}`}
    >
      <Icon name={tone} className={`mx-0.5 h-4 w-4 ${icon}`} />
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
      <p
        aria-live="polite"
        aria-atomic="true"
        className="min-w-0 flex-1 text-sm font-medium leading-5 text-ink [overflow-wrap:anywhere]"
      >
        {message}
      </p>
      <button
        type="button"
        onClick={() => dismiss(id)}
        aria-label="關閉通知"
        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-white/[0.08] hover:text-ink"
      >
        <Icon name="close" className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<(Toast & { id: number })[]>([]);
  const lastId = useRef(0);

  const show = useCallback((toast: Toast) => {
    const id = ++lastId.current;
    setToasts((shown) => [...(MAX_TOASTS > 1 ? shown.slice(1 - MAX_TOASTS) : []), { ...toast, id }]);
  }, []);
  const dismiss = useCallback((id: number) => setToasts((shown) => shown.filter((toast) => toast.id !== id)), []);

  return (
    <ToastContext value={show}>
      {children}
      <div
        data-toast-region=""
        className="z-toast pointer-events-none fixed bottom-5 right-5 flex w-[min(22rem,calc(100vw-2.5rem))] flex-col gap-2.5"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} {...toast} dismiss={dismiss} />
        ))}
      </div>
    </ToastContext>
  );
}
