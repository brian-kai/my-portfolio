"use client";

import { useEffect, useState, type ReactNode } from "react";
import Arrow, { type ArrowKind } from "./arrow-icon";
import { GitHubIcon, LinkedInIcon } from "./components/contact-icons";
import Icon from "./components/icons";
import { files, sites } from "./site-links";
import { useEmailCopy } from "./use-email-copy";

/** An address as a reader writes it: "github.com/brian-kai". */
const shown = (url: string) => url.replace(/^https:\/\/(www\.)?/, "");

const rowClass =
  "flex min-h-16 min-w-0 flex-1 items-center gap-2.5 rounded-xl px-3.5 py-3 sm:gap-4 sm:px-4 md:px-5";
const cardClass = `surface-card-interactive group ${rowClass}`;
/** Drawn finer than the site's other line icons, beside the solid marks of LinkedIn and GitHub. */
const fineIcon = "h-5 w-5 stroke-[1.5]";

type RowBodyProps = {
  icon: ReactNode;
  label: string;
  value: string;
  arrow: ArrowKind;
  /** The email row, the brightest, with room for the copy button that lies over it. */
  email?: boolean;
};

function RowBody({ icon, label, value, arrow, email }: RowBodyProps) {
  return (
    <>
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-elevated transition-colors duration-150 ease-out ${
          email ? "border-line-strong text-ink" : "border-line-default text-ink-secondary group-hover:text-ink"
        }`}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="mono-label block">{label}</span>
        <span
          className={`block font-semibold leading-6 text-ink ${
            email
              ? "whitespace-nowrap text-[13px] min-[390px]:text-[15px] sm:whitespace-normal sm:[overflow-wrap:anywhere]"
              : "text-[15px] [overflow-wrap:anywhere]"
          }`}
        >
          {value}
        </span>
      </span>
      {email ? <span aria-hidden="true" className="hidden w-[5.25rem] shrink-0 sm:block" /> : null}
      <Arrow kind={arrow} className="text-accent shrink-0" />
    </>
  );
}

const copyButton = {
  idle: { label: "複製", look: "border-line-default bg-elevated/95 text-ink-secondary hover:border-line-strong hover:text-ink" },
  copied: { label: "已複製", look: "border-[rgb(var(--accent)/0.4)] bg-[rgb(var(--accent)/0.14)] text-accent-strong" },
  error: { label: "複製失敗", look: "border-rose-400/55 bg-rose-400/15 text-rose-200" },
};

/** The Contact section's rows. The address comes in its two halves and is put together only in the browser, so no page's HTML holds it. */
export default function ContactLinks({ emailUser, emailDomain }: { emailUser: string; emailDomain: string }) {
  const [assembled, setAssembled] = useState(false);
  const { copyState, copyEmail } = useEmailCopy(emailUser, emailDomain);
  const assemble = () => setAssembled(true);

  useEffect(() => {
    const frame = window.requestAnimationFrame(assemble);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const email = `${emailUser}@${emailDomain}`;
  const { label, look } = copyButton[copyState];

  return (
    <div className="grid min-w-0 gap-3">
      <div className="surface-card-interactive relative flex min-w-0 items-center rounded-xl border-line-default hover:border-line-strong">
        {assembled ? (
          <a href={`mailto:${email}`} className={rowClass}>
            <RowBody email icon={<Icon name="email" className={fineIcon} />} label="Email" value={email} arrow="external" />
          </a>
        ) : (
          // Until the address is assembled in the browser: the same row, with the same arrow.
          <button type="button" onClick={assemble} className={`${rowClass} text-left`} aria-label="顯示 Email 地址">
            <RowBody email icon={<Icon name="email" className={fineIcon} />} label="Email" value={`${emailUser.slice(0, 1)}***@${emailDomain}`} arrow="external" />
          </button>
        )}
        {/* Sibling overlay avoids nesting a button inside <a> while keeping Copy inside the Email card left of the arrow. */}
        <div className="pointer-events-none absolute right-9 top-1.5 z-20 sm:right-12 sm:top-1/2 sm:-translate-y-1/2 md:right-[3.25rem]">
          <button
            type="button"
            onClick={() => {
              // Copying before the address is assembled shows it too.
              assemble();
              void copyEmail();
            }}
            className={`pointer-events-auto inline-flex min-h-6 shrink-0 items-center justify-center gap-1 rounded-md border px-2 text-sm font-medium transition-colors duration-150 ease-out sm:min-h-8 sm:min-w-[5.25rem] sm:rounded-lg sm:px-3 ${look}`}
            data-copy-email=""
          >
            {label}
            {copyState === "copied" ? <Icon name="check" className="h-3.5 w-3.5" /> : null}
          </button>
        </div>
      </div>
      <a href={sites.linkedin} target="_blank" rel="noopener noreferrer" className={cardClass}>
        <RowBody icon={<LinkedInIcon />} label="LinkedIn" value={shown(sites.linkedin)} arrow="external" />
      </a>
      <a href={sites.github} target="_blank" rel="noopener noreferrer" className={cardClass}>
        <RowBody icon={<GitHubIcon />} label="GitHub" value={shown(sites.github)} arrow="external" />
      </a>
      {/* Saved instead of opened, as the row's words and its arrow say. */}
      <a href={files.resume} download className={cardClass}>
        <RowBody icon={<Icon name="download" className={fineIcon} />} label="Resume" value="下載履歷 PDF" arrow="down" />
      </a>
    </div>
  );
}
