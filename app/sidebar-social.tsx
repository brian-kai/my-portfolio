"use client";

import { GitHubIcon, LinkedInIcon } from "./components/contact-icons";
import Icon from "./components/icons";
import { sites } from "./site-links";
import { useEmailCopy } from "./use-email-copy";

const iconClass = "h-[1.125rem] w-[1.125rem] shrink-0 stroke-[1.5]";

const itemClass =
  "inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-150 ease-out -outline-offset-2";

const links = [
  { label: "GitHub", href: sites.github, icon: <GitHubIcon className={iconClass} /> },
  { label: "LinkedIn", href: sites.linkedin, icon: <LinkedInIcon className={iconClass} /> },
];

/**
 * The sidebar's monochrome contact row, from lg up: GitHub and LinkedIn in a new tab, and the email
 * icon, which copies the address and says so in a toast (the Contact section's copy button, with
 * its own state). Below lg the Contact section and the footer carry the same links.
 */
export default function SidebarSocial({ emailUser, emailDomain }: { emailUser: string; emailDomain: string }) {
  const { copyState, copyEmail } = useEmailCopy(emailUser, emailDomain);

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
              ? "bg-[rgb(var(--accent)/0.1)] text-accent-strong"
              : copyState === "error"
                ? "bg-rose-400/10 text-rose-200"
                : "text-ink-muted hover:bg-white/[0.05] hover:text-ink"
          }`}
        >
          <Icon name={copyState === "copied" ? "check" : "email"} className={iconClass} />
        </button>
      </li>
    </ul>
  );
}
