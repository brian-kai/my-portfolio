import Arrow from "./arrow-icon";
import { container } from "./home-layout";
import { githubUrl, linkedinUrl, resumeHref } from "./site-config";
import BrandLogo from "@/components/BrandLogo";
import SmartLink from "./smart-link";

type SiteFooterProps = {
  /** The homepage's section links, the same ones the nav shows. */
  items: { label: string; href: string }[];
  /** E.g. lg:hidden, where the homepage's sidebar carries the copyright and links. */
  className?: string;
};

const outboundLinkClass =
  "inline-flex items-center gap-1 rounded-sm py-1 text-ink-secondary transition-colors duration-150 hover:text-[rgb(var(--accent))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]";

/** The homepage footer: brand, copyright, section links and outbound links. */
export default function SiteFooter({ items, className = "" }: SiteFooterProps) {
  // In the Contact section's order; LinkedIn only when its URL is set (app/site-config.ts).
  const outbound = [
    ...(linkedinUrl ? [{ label: "LinkedIn", href: linkedinUrl }] : []),
    { label: "GitHub", href: githubUrl },
    { label: "Resume", href: resumeHref },
  ];

  return (
    <footer className={`relative border-t border-line-subtle bg-canvas ${className}`}>
      {/* At the end of the page the back-to-top button (app/back-to-top.tsx) shows in the bottom
          right corner. The bottom padding is its offset + size + 24px (16 + 44 + 24 on phones,
          24 + 48 + 24 from md), so at any width it keeps 24px clear of every footer link. */}
      <div className={`${container} flex flex-col gap-6 px-5 pb-21 pt-10 text-sm text-ink-muted sm:px-6 md:px-8 md:pb-24 lg:flex-row lg:items-center lg:justify-between`}>
        <div>
          <BrandLogo />
          <p className="mt-3 text-xs text-ink-muted">© 2026 Kevin Huang | Kai-Chun Huang. All rights reserved.</p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-sm py-1 text-ink-muted transition-colors duration-150 hover:text-[rgb(var(--accent))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]"
            >
              {item.label}
            </a>
          ))}
          <span className="hidden h-3.5 w-px bg-line-default sm:inline-block" aria-hidden="true" />
          {outbound.map((link) => (
            <SmartLink key={link.label} href={link.href} className={outboundLinkClass}>
              {link.label} <Arrow kind="external" />
            </SmartLink>
          ))}
        </nav>
      </div>
    </footer>
  );
}
