import Link from "next/link";
import type { ReactNode } from "react";
import ActiveSectionNav from "./active-section-nav";
import PageBackdrop from "./components/page-backdrop";
import ScrollToHash from "./components/scroll-to-hash";
import MobileMenu from "./mobile-menu";
import PageReveal from "./page-reveal";
import ScrollProgress from "./scroll-progress";
import SiteBrand from "./site-brand";
import { resumeHref } from "./site-config";
import SubpageFooter, { type SubpageKey } from "./subpage-footer";

type SubpageFrameProps = {
  /** Sections listed in the header, e.g. { label: "Results", href: "#results" }. */
  items: { label: string; href: string }[];
  backHref: string;
  /** Homepage section the page belongs to, e.g. "Projects"; shown as "← Projects". */
  backLabel: string;
  /** The two pages the footer suggests reading next. */
  next: SubpageKey[];
  theme?: "emerald" | "amber";
  /** A wider content column (and header) than the usual max-w-6xl. */
  wide?: boolean;
  /** Border and background of the header bar, for pages with their own colour theme. */
  barClassName?: string;
  children: ReactNode;
};

/**
 * The frame every detail page shares: backdrop, fixed header, content column and footer. The
 * header has the homepage header's parts (logo, section nav, Resume) plus the way back; below lg
 * the sections and Resume move into the drawer.
 */
export default function SubpageFrame({
  items,
  backHref,
  backLabel,
  next,
  theme = "emerald",
  wide = false,
  barClassName = "border-line-subtle bg-[var(--bg-nav)]",
  children,
}: SubpageFrameProps) {
  // The bar's edges line up with the content column.
  const width = wide ? "max-w-7xl" : "max-w-6xl";
  return (
    <main
      className={`${theme === "amber" ? "theme-amber " : ""}relative min-h-screen overflow-x-hidden bg-canvas text-ink [overflow-wrap:anywhere]`}
    >
      <PageBackdrop theme={theme} />
      <PageReveal />
      <nav
        className={`z-nav fixed inset-x-0 top-0 border-b backdrop-blur-xl ${barClassName}`}
      >
        <div className={`mx-auto flex items-center justify-between gap-3 px-4 py-3 md:px-6 ${width}`}>
          <MobileMenu items={items} title="On this page" backHref={backHref} backLabel={backLabel} />

          <SiteBrand subtitleClassName="hidden xl:block" />

          <Link href={backHref} className="btn btn-secondary btn-sm shrink-0 lg:hidden">
            ← <span className="hidden sm:inline">{backLabel}</span>
            <span className="sm:hidden">Back</span>
          </Link>

          <div className="hidden items-center gap-2 lg:flex xl:gap-3">
            <ActiveSectionNav items={items} />
            <Link href={backHref} className="btn btn-secondary btn-sm shrink-0">
              ← {backLabel}
            </Link>
            <a href={resumeHref} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm shrink-0">
              Resume
            </a>
          </div>
        </div>
        <ScrollProgress />
      </nav>
      {/* Where the "skip to content" link in the root layout lands. */}
      <span id="content" tabIndex={-1} />

      {/* The bottom padding keeps the back-to-top button (fixed, bottom-right) 24px clear of the
          closing panel once the page is scrolled to its end. */}
      <div className={`relative z-10 mx-auto ${width} px-5 pb-21 pt-28 sm:px-6 md:pb-24 md:pt-32`}>
        {children}
        <SubpageFooter next={next} />
      </div>
      <ScrollToHash />
    </main>
  );
}
