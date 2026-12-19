"use client";

import { useEffect, useState } from "react";
import { isSafeHref } from "../lib/security";
import Arrow, { type ArrowKind } from "./arrow-icon";
import { DownloadIcon, EmailIcon, GitHubIcon, LinkedInIcon } from "./components/contact-icons";
import { useEmailCopy } from "./use-email-copy";

export type ContactLinksProps = {
  emailUser: string;
  emailDomain: string;
  github: string;
  linkedin?: string;
  resumeHref: string;
};

const icons = {
  email: <EmailIcon />,
  linkedin: <LinkedInIcon />,
  github: <GitHubIcon />,
  resume: <DownloadIcon />,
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
  const { copyState, copyEmail } = useEmailCopy(emailUser, emailDomain);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setEmail(`${emailUser}@${emailDomain}`);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [emailUser, emailDomain]);

  const maskedEmail = `${emailUser.slice(0, 1)}***@${emailDomain}`;
  const mailtoHref = email ? `mailto:${email}` : null;
  const safeEmailHref = mailtoHref && isSafeHref(mailtoHref) ? mailtoHref : null;

  const copy = () => {
    // Copying before the address is assembled shows it too.
    if (!email) setEmail(`${emailUser}@${emailDomain}`);
    void copyEmail();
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
          onClick={copy}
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
