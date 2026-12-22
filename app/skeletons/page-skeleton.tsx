"use client";

import { usePathname } from "next/navigation";
import PageBackdrop from "../components/page-backdrop";
import { homeLayout } from "../home-layout";
import HomeSkeleton from "./home";
import SubpageSkeleton, { type SubpageLook } from "./subpage";

/** The detail pages whose frame or hero differs from the usual one (tests/e2e/skeleton.e2e.mjs checks them all). */
const looks: Record<string, SubpageLook> = {
  "/database-design-tutoring": { photo: "landscape" },
  "/honor-student": { amber: true, wide: true, photo: "portrait" },
  "/student-association": { amber: true, photo: "landscape" },
};

/**
 * The placeholder for the page at the current URL. One fallback covers every route (app/loading.tsx),
 * and the homepage's two columns and the detail pages are laid out differently, so the URL decides:
 * on the server for a page load, in the browser for a link inside the site. (The not-found page needs
 * none: it is never streamed.)
 */
export default function PageSkeleton() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const look = looks[pathname];

  return (
    // A little taller than the window, like every page: the scrollbar is there from the start, so the
    // page does not shift sideways when it arrives.
    <main
      aria-busy="true"
      aria-label="載入頁面內容"
      className={`${homeLayout.main} min-h-[110vh] ${look?.amber ? "theme-amber" : ""}`}
    >
      <PageBackdrop theme={look?.amber ? "amber" : "emerald"} navLine={isHome ? "below-lg" : "always"} />
      <span className="sr-only">載入內容中...</span>
      {/* Where the "skip to content" link lands until the page has its own. */}
      <span id="content" tabIndex={-1} />
      <div aria-hidden="true" className="pointer-events-none">
        {isHome ? <HomeSkeleton /> : <SubpageSkeleton {...look} />}
      </div>
    </main>
  );
}
