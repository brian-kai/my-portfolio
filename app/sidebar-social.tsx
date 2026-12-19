"use client";

import { isSafeHref } from "../lib/security";
import { EmailIcon, GitHubIcon, LinkedInIcon } from "./components/contact-icons";
import { useEmailCopy } from "./use-email-copy";

type SidebarSocialProps = {
  emailUser: string;
  emailDomain: string;
  github: string;
  linkedin?: string;
};

const iconClass = "h-[1.125rem] w-[1.125rem] shrink-0";

const itemClass =
  "inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]";

/**
 * The sidebar's monochrome contact row, from lg up: GitHub and LinkedIn in a new tab, and the email
 * icon, which copies the address and says so in a toast (the Contact section's copy button, with
 * its own state). Below lg the Contact section and the footer carry the same links.
 */
export default function SidebarSocial({ emailUser, emailDomain, github, linkedin }: SidebarSocialProps) {
  const { copyState, copyEmail } = useEmailCopy(emailUser, emailDomain);
  const links = [
    { label: "GitHub", href: github, icon: <GitHubIcon className={iconClass} /> },
    ...(linkedin ? [{ label: "LinkedIn", href: linkedin, icon: <LinkedInIcon className={iconClass} /> }] : []),
  ].filter((link) => isSafeHref(link.href));

  return (
    <ul aria-label="社群連結" className="-ml-2.5 flex items-center gap-1">
      {links.map((link) => (
        <li key={link.label}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label}
            title={link.label}
            className={`${itemClass} text-ink-muted hover:bg-white/[0.05] hover:text-ink`}
          >
            {link.icon}
          </a>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={() => void copyEmail()}
          aria-label="複製 Email 地址"
          title="複製 Email 地址"
          className={`${itemClass} ${
            copyState === "copied"
              ? "bg-[rgb(var(--accent)/0.1)] text-[rgb(var(--accent-strong))]"
              : copyState === "error"
                ? "bg-rose-400/10 text-rose-200"
                : "text-ink-muted hover:bg-white/[0.05] hover:text-ink"
          }`}
        >
          {copyState === "copied" ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={iconClass} aria-hidden="true">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          ) : (
            <EmailIcon className={iconClass} />
          )}
        </button>
      </li>
    </ul>
  );
}
