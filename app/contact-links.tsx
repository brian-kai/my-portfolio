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

const rowPadClass = "gap-2.5 px-3.5 py-3 sm:gap-4 sm:px-4 md:px-5";
const rowClass =
  `surface-card-interactive group flex min-h-16 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent))] ${rowPadClass}`;

type RowContent = {
  icon: React.ReactNode;
  label: string;
  value: string;
  primary?: boolean;
  /** Optional class override for value text wrapping/sizing. */
  valueClassName?: string;
  /** Reserves inline horizontal space before the trailing arrow (e.g. for an overlaid action button). */
  trailingSlot?: React.ReactNode;
};

function RowBody({ icon, label, value, primary, valueClassName, trailingSlot, arrow }: RowContent & { arrow: ArrowKind }) {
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
        <span className={valueClassName ?? "block text-[15px] leading-6 font-semibold text-ink [overflow-wrap:anywhere]"}>
          {value}
        </span>
      </span>
      {trailingSlot}
      <Arrow kind={arrow} className="arrow-accent shrink-0" />
    </>
  );
}

/** A contact link; nothing at all if its href is not safe. */
function Row({ href, download, bare, ...content }: RowContent & {
  href: string;
  /** Saves the file instead of opening it, matching the row's "download" wording and arrow. */
  download?: boolean;
  /** When true, the caller wraps the row in the card surface. */
  bare?: boolean;
}) {
  if (!isSafeHref(href)) {
    return null;
  }

  const external = href.startsWith("http");
  // Upper-right arrow for anything that leaves the page: other sites and mailto:.
  const leaves = external || href.startsWith("mailto:");
  return (
    <a
      href={href}
      download={download || undefined}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={
        bare
          ? `flex min-h-16 min-w-0 flex-1 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent))] ${rowPadClass}`
          : `${rowClass} min-w-0 flex-1 ${content.primary ? "border-line-default" : ""}`
      }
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

  const emailValueClass =
    "block text-[13px] min-[390px]:text-[15px] leading-6 font-semibold text-ink whitespace-nowrap sm:whitespace-normal sm:[overflow-wrap:anywhere]";
  const copySpacer = <span aria-hidden="true" className="hidden w-[5.25rem] shrink-0 sm:block" />;

  return (
    <div className="grid min-w-0 gap-3">
      <div className="surface-card-interactive group relative flex min-w-0 items-center rounded-xl border-line-default">
        {email && safeEmailHref ? (
          <Row
            icon={icons.email}
            label="Email"
            value={email}
            href={safeEmailHref}
            primary
            bare
            valueClassName={emailValueClass}
            trailingSlot={copySpacer}
          />
        ) : (
          // Until the address is assembled in the browser: the same row, with the same arrow.
          <button
            type="button"
            onClick={() => setEmail(`${emailUser}@${emailDomain}`)}
            className={`flex min-h-16 min-w-0 flex-1 items-center rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent))] ${rowPadClass}`}
            aria-label="顯示 Email 地址"
          >
            <RowBody
              icon={icons.email}
              label="Email"
              value={maskedEmail}
              primary
              valueClassName={emailValueClass}
              trailingSlot={copySpacer}
              arrow="external"
            />
          </button>
        )}
        {/* Sibling overlay avoids nesting a button inside <a> while keeping Copy inside the Email card left of the arrow. */}
        <div className="pointer-events-none absolute right-9 top-1.5 z-20 sm:right-12 sm:top-1/2 sm:-translate-y-1/2 md:right-[3.25rem]">
          <button
            type="button"
            data-no-spotlight
            onClick={(event) => {
              event.stopPropagation();
              copy();
            }}
            className={`pointer-events-auto inline-flex min-h-6 shrink-0 items-center justify-center rounded-md border px-2 text-sm font-medium transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent))] sm:min-h-8 sm:min-w-[5.25rem] sm:rounded-lg sm:px-3 ${
              copyState === "copied"
                ? "border-[rgb(var(--accent)/0.4)] bg-[rgb(var(--accent)/0.14)] text-[rgb(var(--accent-strong))]"
                : copyState === "error"
                  ? "border-rose-400/55 bg-rose-400/15 text-rose-200"
                  : "border-line-default bg-elevated/95 text-ink-secondary hover:border-line-strong hover:text-ink"
            }`}
            aria-live="polite"
          >
            {copyLabel}
          </button>
        </div>
      </div>
      {linkedin ? (
        <Row icon={icons.linkedin} label="LinkedIn" value={linkedin.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} href={linkedin} />
      ) : null}
      <Row icon={icons.github} label="GitHub" value={github.replace(/^https?:\/\//, "")} href={github} />
      <Row icon={icons.resume} label="Resume" value="下載履歷 PDF" href={resumeHref} download />
    </div>
  );
}
