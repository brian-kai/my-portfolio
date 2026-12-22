import Link from "next/link";
import type { ReactNode } from "react";
import ActiveSectionNav from "./active-section-nav";
import PageBackdrop from "./components/page-backdrop";
import ScrollToHash from "./components/scroll-to-hash";
import MobileMenu from "./mobile-menu";
import PageReveal from "./page-reveal";
import ScrollProgress from "./scroll-progress";
import BrandLogo from "@/components/BrandLogo";
import ResumeButton from "./resume-button";
import { wayBack, type DetailPath } from "./detail-pages";
import type { SectionLink } from "./site-links";
import SubpageFooter from "./subpage-footer";

type SubpageFrameProps = {
  /** The page's own path. What it is called, belongs to and leads on to is in app/detail-pages.ts. */
  path: DetailPath;
  /** Sections listed in the header, e.g. { label: "Results", href: "#results" }. */
  items: readonly SectionLink[];
  theme?: "emerald" | "amber";
  /** A wider content column (and header) than the usual max-w-6xl. */
  wide?: boolean;
  children: ReactNode;
};

/**
 * The frame every detail page shares: backdrop, fixed header, content column and footer. The
 * header has the homepage header's parts (logo, section nav, Resume) plus the way back; below lg
 * the sections and Resume move into the drawer.
 */
export default function SubpageFrame({ path, items, theme = "emerald", wide = false, children }: SubpageFrameProps) {
  const back = wayBack(path);
  // The bar's edges line up with the content column.
  const width = wide ? "max-w-7xl" : "max-w-6xl";
  return (
    <main
      className={`${theme === "amber" ? "theme-amber " : ""}relative min-h-screen overflow-x-hidden bg-canvas text-ink [overflow-wrap:anywhere]`}
    >
      <PageBackdrop theme={theme} />
      <PageReveal />
      <nav className="z-nav fixed inset-x-0 top-0 border-b border-line-subtle bg-[var(--bg-nav)] backdrop-blur-xl">
        <div className={`mx-auto flex items-center justify-between gap-3 px-4 py-3 md:px-6 ${width}`}>
          <MobileMenu items={items} title="On this page" back={back} />

          <BrandLogo />

          <Link href={back.href} className="btn btn-secondary btn-sm shrink-0 lg:hidden">
            ← <span className="hidden sm:inline">{back.label}</span>
            <span className="sm:hidden">Back</span>
          </Link>

          <div className="hidden items-center gap-2 lg:flex xl:gap-3">
            <ActiveSectionNav items={items} />
            <Link href={back.href} className="btn btn-secondary btn-sm shrink-0">
              ← {back.label}
            </Link>
            <ResumeButton className="btn-primary btn-sm shrink-0" />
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
        <SubpageFooter path={path} />
      </div>
      <ScrollToHash />
    </main>
  );
}
