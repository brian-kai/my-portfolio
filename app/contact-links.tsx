"use client";

import { useEffect, useRef, useState } from "react";
import { isSafeHref } from "../lib/security";
import Arrow, { type ArrowKind } from "./arrow-icon";
import { useToast } from "./components/ui-feedback";

export type ContactLinksProps = {
  emailUser: string;
  emailDomain: string;
  github: string;
  linkedin?: string;
  resumeHref: string;
};

const iconClass = "h-5 w-5 shrink-0";

const icons = {
  email: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={iconClass} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
    </svg>
  ),
  linkedin: (
    <svg viewBox="0 0 24 24" fill="currentColor" className={iconClass} aria-hidden="true">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  ),
  github: (
    <svg viewBox="0 0 16 16" fill="currentColor" className={iconClass} aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  ),
  resume: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={iconClass} aria-hidden="true">
      <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" />
    </svg>
  ),
};

const rowClass =
  "surface-card-interactive group flex min-h-16 items-center gap-3 rounded-xl px-3.5 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent))] sm:gap-4 sm:px-4 md:px-5";

type RowContent = {
  icon: React.ReactNode;
  label: string;
  value: string;
  primary?: boolean;
  /** Drops the trailing arrow on phones, where the row needs the width for its text. */
  arrowFromSm?: boolean;
};

function RowBody({ icon, label, value, primary, arrowFromSm, arrow }: RowContent & { arrow: ArrowKind }) {
  return (
    <>
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150 ease-out ${
          primary
            ? "border-line-strong bg-elevated text-ink"
            : "border-line-default bg-elevated text-ink-secondary group-hover:text-ink"
        }`}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
          {label}
        </span>
        <span className="block text-[15px] leading-6 font-semibold text-ink [overflow-wrap:anywhere]">
          {value}
        </span>
      </span>
      <Arrow kind={arrow} className={`arrow-accent ${arrowFromSm ? "hidden sm:block" : ""}`} />
    </>
  );
}

/** A contact link; nothing at all if its href is not safe. */
function Row({ href, download, ...content }: RowContent & {
  href: string;
  /** Saves the file instead of opening it, matching the row's "download" wording and arrow. */
  download?: boolean;
}) {
  if (!isSafeHref(href)) {
    return null;
  }

  const external = href.startsWith("http");
  // ↗ for anything that leaves the page: other sites, and mailto:, which opens the mail app.
  const leaves = external || href.startsWith("mailto:");
  return (
    <a
      href={href}
      download={download || undefined}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={`${rowClass} min-w-0 flex-1 ${
        content.primary ? "border-line-default" : ""
      }`}
    >
      <RowBody {...content} arrow={download ? "down" : leaves ? "external" : "right"} />
    </a>
  );
}

export default function ContactLinks({ emailUser, emailDomain, github, linkedin, resumeHref }: ContactLinksProps) {
  const [email, setEmail] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const latestAttempt = useRef(0);
  const copyTimeoutRef = useRef<number | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setEmail(`${emailUser}@${emailDomain}`);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [emailUser, emailDomain]);

  useEffect(() => {
    return () => {
      latestAttempt.current = 0;
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = null;
      }
    };
  }, []);

  const maskedEmail = `${emailUser.slice(0, 1)}***@${emailDomain}`;
  const mailtoHref = email ? `mailto:${email}` : null;
  const safeEmailHref = mailtoHref && isSafeHref(mailtoHref) ? mailtoHref : null;

  const scheduleReset = () => {
    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
    }
    copyTimeoutRef.current = window.setTimeout(() => {
      setCopyState("idle");
      copyTimeoutRef.current = null;
    }, 1800);
  };

  const copyEmail = async () => {
    const assembled = email ?? `${emailUser}@${emailDomain}`;
    if (!email) {
      setEmail(assembled);
    }
    // An older permission prompt can settle after a retry or navigation.
    // Leave the previous feedback timer running until a new result arrives.
    const attempt = ++latestAttempt.current;
    let copied = false;
    try {
      await navigator.clipboard.writeText(assembled);
      copied = true;
    } catch {
      // Missing or denied Clipboard API. The mailto link remains available.
    }
    if (attempt !== latestAttempt.current) return;
    if (copied) {
      setCopyState("copied");
      toast({ message: "已複製 Email 地址", tone: "success" });
    } else {
      setCopyState("error");
      toast({ message: "無法複製，請直接點擊 Email 寄信", tone: "error" });
    }
    scheduleReset();
  };

  const copyLabel =
    copyState === "copied" ? "已複製 ✓" : copyState === "error" ? "複製失敗" : "複製";

  return (
    <div className="grid min-w-0 gap-3">
      <div className="relative flex min-w-0 items-stretch gap-2">
        {email && safeEmailHref ? (
          <Row icon={icons.email} label="Email" value={email} href={safeEmailHref} primary arrowFromSm />
        ) : (
          // Until the address is assembled in the browser: the same row, with the same ↗ arrow.
          <button
            type="button"
            onClick={() => setEmail(`${emailUser}@${emailDomain}`)}
            className={`${rowClass} min-w-0 flex-1 border-line-default text-left`}
            aria-label="顯示 Email 地址"
          >
            <RowBody icon={icons.email} label="Email" value={maskedEmail} primary arrowFromSm arrow="external" />
          </button>
        )}
        {/* Phones: a small chip in the row's corner, so the address keeps the full width and
            stays on one line from 360px. From sm up it is a button beside the row. */}
        <button
          type="button"
          data-no-spotlight
          onClick={copyEmail}
          className={`surface-card-interactive absolute right-1.5 top-1.5 inline-flex min-h-6 shrink-0 items-center justify-center rounded-md border px-2 text-sm font-semibold after:absolute after:-inset-1.5 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent))] max-sm:bg-elevated/95 sm:relative sm:right-auto sm:top-auto sm:min-h-16 sm:min-w-[5.25rem] sm:rounded-xl sm:px-4 sm:after:hidden ${
            copyState === "copied"
              ? "border-[rgb(var(--accent)/0.4)] bg-[rgb(var(--accent)/0.1)] text-[rgb(var(--accent-strong))]"
              : copyState === "error"
                ? "border-rose-400/55 bg-rose-400/10 text-rose-200"
                : "border-line-subtle text-ink-secondary hover:text-ink"
          }`}
          aria-live="polite"
        >
          {copyLabel}
        </button>
      </div>
      {linkedin ? (
        <Row icon={icons.linkedin} label="LinkedIn" value={linkedin.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} href={linkedin} />
      ) : null}
      <Row icon={icons.github} label="GitHub" value={github.replace(/^https?:\/\//, "")} href={github} />
      <Row icon={icons.resume} label="Resume" value="下載履歷 PDF" href={resumeHref} download />
    </div>
  );
}
