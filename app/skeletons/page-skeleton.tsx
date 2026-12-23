import type { ReactNode } from "react";
import PageBackdrop from "../components/page-backdrop";
import { homeLayout } from "../home-layout";

type PageSkeletonProps = {
  /** The colours and the hairline under the bar, as the page has them (app/subpage-frame.tsx, app/(home)/page.tsx). */
  amber?: boolean;
  navLine?: "always" | "below-lg";
  children: ReactNode;
};

/**
 * What a page shows while it streams in: placeholders in its own layout, so nothing moves when it
 * arrives. Each route has its own (its loading.tsx), which a link to it has already fetched.
 *
 * Server components only, down to the last placeholder: it needs no script. Next.js 16.2 also took the
 * script of a client component, which has no box, for the page's first element: it scrolled to nothing,
 * and the page opened as far down as the last one was left. 16.5.3 no longer does.
 */
export default function PageSkeleton({ amber, navLine = "always", children }: PageSkeletonProps) {
  return (
    // A little taller than the window, like every page: the scrollbar is there from the start, so the
    // page does not shift sideways when it arrives.
    <main
      aria-busy="true"
      aria-label="載入頁面內容"
      className={`${homeLayout.main} min-h-[110vh] ${amber ? "theme-amber" : ""}`}
    >
      <PageBackdrop theme={amber ? "amber" : "emerald"} navLine={navLine} />
      <span className="sr-only">載入內容中...</span>
      {/* Where the "skip to content" link lands until the page has its own. */}
      <span id="content" tabIndex={-1} />
      <div aria-hidden="true" className="pointer-events-none">
        {children}
      </div>
    </main>
  );
}
