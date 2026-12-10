import Arrow from "./arrow-icon";
import { container } from "./home-layout";
import { githubUrl, resumeHref } from "./site-config";
import SiteBrand from "./site-brand";
import SmartLink from "./smart-link";

type SiteFooterProps = {
  /** The homepage's section links, the same ones the nav shows. */
  items: { label: string; href: string }[];
};

/** The homepage footer: brand, copyright, section links and outbound links. */
export default function SiteFooter({ items }: SiteFooterProps) {
  return (
    <footer className="relative border-t border-line-subtle bg-canvas">
      <div className={`${container} flex flex-col gap-6 px-5 py-10 text-sm text-ink-muted sm:px-6 md:px-8 lg:flex-row lg:items-center lg:justify-between`}>
        <div>
          <SiteBrand subtitleClassName="hidden sm:block" />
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
          <SmartLink
            href={githubUrl}
            className="inline-flex items-center gap-1 rounded-sm py-1 text-ink-secondary transition-colors duration-150 hover:text-[rgb(var(--accent))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]"
          >
            GitHub <Arrow kind="external" />
          </SmartLink>
          <SmartLink
            href={resumeHref}
            className="inline-flex items-center gap-1 rounded-sm py-1 text-ink-secondary transition-colors duration-150 hover:text-[rgb(var(--accent))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]"
          >
            Resume <Arrow kind="external" />
          </SmartLink>
        </nav>
      </div>
    </footer>
  );
}
