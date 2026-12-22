"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type Toast = { message: string; tone: keyof typeof tones };

const MAX_TOASTS = 3;
const TOAST_DURATION_MS = 2800;

const tones = {
  success: {
    border: "border-[rgb(var(--status-success)/0.3)]",
    icon: "text-[var(--status-success-text)]",
    dot: "bg-[rgb(var(--status-success))]",
    mark: "m7 10.2 2 2 4-4.2",
  },
  error: {
    border: "border-[rgb(var(--status-error)/0.34)]",
    icon: "text-[var(--status-error-text)]",
    dot: "bg-[rgb(var(--status-error))]",
    mark: "M12.5 7.5 7.5 12.5M7.5 7.5l5 5",
  },
};

const ToastContext = createContext<(toast: Toast) => void>(() => {});

/** Shows a toast in the corner of the window. */
export const useToast = () => useContext(ToastContext);

/** The tone's mark in a circle. */
export function ToneIcon({ tone }: { tone: Toast["tone"] }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" />
      <path d={tones[tone].mark} />
    </svg>
  );
}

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
      <span className={`relative flex h-5 w-5 shrink-0 items-center justify-center ${icon}`} aria-hidden="true">
        <ToneIcon tone={tone} />
      </span>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm font-medium leading-5 text-ink [overflow-wrap:anywhere]">{message}</p>
      <button
        type="button"
        onClick={() => dismiss(id)}
        aria-label="關閉通知"
        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-white/[0.08] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<(Toast & { id: number })[]>([]);
  const lastId = useRef(0);

  const show = useCallback((toast: Toast) => {
    const id = ++lastId.current;
    setToasts((shown) => [...shown.slice(1 - MAX_TOASTS), { ...toast, id }]);
  }, []);
  const dismiss = useCallback((id: number) => setToasts((shown) => shown.filter((toast) => toast.id !== id)), []);

  return (
    <ToastContext value={show}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="z-toast pointer-events-none fixed bottom-5 right-5 flex w-[min(22rem,calc(100vw-2.5rem))] flex-col gap-2.5"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} {...toast} dismiss={dismiss} />
        ))}
      </div>
    </ToastContext>
  );
}
