"use client";

import type React from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type FeedbackTone = "info" | "success" | "warning" | "error";

export type ToastOptions = {
  message: string;
  tone?: FeedbackTone;
  durationMs?: number; // default 2800
};

type ToastItem = {
  id: number;
  message: string;
  tone: FeedbackTone;
};

type ToastContextValue = {
  toast: (options: ToastOptions) => void;
};

const MAX_TOASTS = 3;
const DEFAULT_TOAST_DURATION_MS = 2800;

const noopToast = () => {};
const defaultToastContext: ToastContextValue = { toast: noopToast };
const ToastContext = createContext<ToastContextValue>(defaultToastContext);

const toneStyles: Record<
  FeedbackTone,
  {
    border: string;
    bannerSurface: string;
    accentBar: string;
    iconText: string;
    titleText: string;
    dot: string;
  }
> = {
  info: {
    border: "border-[rgb(var(--status-info)/0.3)]",
    bannerSurface: "bg-[rgb(var(--status-info)/0.06)]",
    accentBar: "bg-[rgb(var(--status-info))]",
    iconText: "text-[var(--status-info-text)]",
    titleText: "text-[var(--status-info-text)]",
    dot: "bg-[rgb(var(--status-info))]",
  },
  success: {
    border: "border-[rgb(var(--status-success)/0.3)]",
    bannerSurface: "bg-[rgb(var(--status-success)/0.06)]",
    accentBar: "bg-[rgb(var(--status-success))]",
    iconText: "text-[var(--status-success-text)]",
    titleText: "text-[var(--status-success-text)]",
    dot: "bg-[rgb(var(--status-success))]",
  },
  warning: {
    border: "border-[rgb(var(--status-warning)/0.32)]",
    bannerSurface: "bg-[rgb(var(--status-warning)/0.06)]",
    accentBar: "bg-[rgb(var(--status-warning))]",
    iconText: "text-[var(--status-warning-text)]",
    titleText: "text-[var(--status-warning-text)]",
    dot: "bg-[rgb(var(--status-warning))]",
  },
  error: {
    border: "border-[rgb(var(--status-error)/0.34)]",
    bannerSurface: "bg-[rgb(var(--status-error)/0.07)]",
    accentBar: "bg-[rgb(var(--status-error))]",
    iconText: "text-[var(--status-error-text)]",
    titleText: "text-[var(--status-error-text)]",
    dot: "bg-[rgb(var(--status-error))]",
  },
};

function ToneIcon({ tone, className = "h-4 w-4" }: { tone: FeedbackTone; className?: string }) {
  switch (tone) {
    case "success":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" />
          <path d="m7 10.2 2 2 4-4.2" />
        </svg>
      );
    case "warning":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M10 3.2 17.2 16H2.8L10 3.2Z" />
          <path d="M10 8v3.6M10 14h.01" />
        </svg>
      );
    case "error":
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" />
          <path d="M12.5 7.5 7.5 12.5M7.5 7.5l5 5" />
        </svg>
      );
    case "info":
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" />
          <path d="M10 9.2V14M10 6.5h.01" />
        </svg>
      );
  }
}

export function ToastProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(0);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({ message, tone = "info", durationMs = DEFAULT_TOAST_DURATION_MS }: ToastOptions) => {
      const id = ++nextIdRef.current;
      setToasts((prev) => [...prev.slice(-(MAX_TOASTS - 1)), { id, message, tone }]);

      const resolvedDuration = Number.isFinite(durationMs) ? durationMs : DEFAULT_TOAST_DURATION_MS;
      if (resolvedDuration > 0) {
        const timer = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, resolvedDuration);
        timersRef.current.set(id, timer);
      }
    },
    [],
  );

  useEffect(() => {
    const activeIds = new Set(toasts.map((item) => item.id));
    for (const [id, timer] of timersRef.current.entries()) {
      if (!activeIds.has(id)) {
        window.clearTimeout(timer);
        timersRef.current.delete(id);
      }
    }
  }, [toasts]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-5 right-5 z-[var(--z-toast)] flex w-[min(22rem,calc(100vw-2.5rem))] flex-col gap-2.5"
      >
        {toasts.map((item) => {
          const styles = toneStyles[item.tone];
          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-center gap-3 rounded-xl border bg-elevated/95 px-3.5 py-3 shadow-[var(--shadow-modal)] backdrop-blur-md ${styles.border}`}
            >
              <span className={`relative flex h-5 w-5 shrink-0 items-center justify-center ${styles.iconText}`} aria-hidden="true">
                <ToneIcon tone={item.tone} />
              </span>
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`} aria-hidden="true" />
              <p className="min-w-0 flex-1 text-sm font-medium leading-5 text-ink [overflow-wrap:anywhere]">
                {item.message}
              </p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="關閉通知"
                className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-white/[0.08] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]"
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): { toast: (options: ToastOptions) => void } {
  return useContext(ToastContext);
}

export function Skeleton({ className }: { className?: string }): React.ReactElement {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-lg border border-line-subtle bg-elevated/90 ${className ?? ""}`.trim()}
    />
  );
}

export function Spinner({ label, className }: { label?: string; className?: string }): React.ReactElement {
  return (
    <span
      role="status"
      aria-label={label ? undefined : "載入中"}
      className={`inline-flex items-center gap-2 ${className ?? ""}`.trim()}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4 shrink-0 text-[rgb(var(--accent))] motion-safe:animate-spin"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2.25" />
        <path
          d="M21 12a9 9 0 0 0-9-9"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
        />
      </svg>
      {label ? <span className="text-sm text-ink-secondary">{label}</span> : null}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  className,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}): React.ReactElement {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-line-subtle bg-surface/85 px-6 py-10 text-center ${className ?? ""}`.trim()}
    >
      <span
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-line-subtle bg-elevated text-ink-secondary"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4M8.5 11h5" />
        </svg>
      </span>
      <p style={{ textAlign: "center" }} className="mt-4 text-base font-bold text-ink">
        {title}
      </p>
      {description ? (
        <p style={{ textAlign: "center" }} className="mt-1.5 max-w-md text-sm leading-6 text-ink-secondary">
          {description}
        </p>
      ) : null}
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction} className="btn btn-secondary btn-sm mt-5 rounded-xl">
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function AlertBanner({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: FeedbackTone;
  title?: string;
  children: React.ReactNode;
  className?: string;
}): React.ReactElement {
  const styles = toneStyles[tone];

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`relative overflow-hidden rounded-xl border px-4 py-3.5 text-sm leading-6 text-ink ${styles.border} ${styles.bannerSurface} ${className ?? ""}`.trim()}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${styles.accentBar}`} />
      <div className="flex items-start gap-3 pl-1.5">
        <span className={`mt-0.5 shrink-0 ${styles.iconText}`} aria-hidden="true">
          <ToneIcon tone={tone} />
        </span>
        <div className="min-w-0 flex-1">
          {title ? <p className={`mb-1 text-sm font-bold leading-5 ${styles.titleText}`}>{title}</p> : null}
          <div className="text-sm leading-6 text-ink-secondary">{children}</div>
        </div>
      </div>
    </div>
  );
}
