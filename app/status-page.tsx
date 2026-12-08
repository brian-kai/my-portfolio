import Link from "next/link";
import type { ReactNode } from "react";
import PageBackdrop from "./components/page-backdrop";
import SiteBrand from "./site-brand";

/** The frame of the error and not-found pages: the site's header, one centred column and a footer. */
export default function StatusPage({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#070a0d] text-white [overflow-wrap:anywhere]">
      <PageBackdrop />

      <nav className="z-nav fixed inset-x-0 top-0 border-b border-white/10 bg-[#070a0d]/85 shadow-[0_18px_48px_rgba(0,0,0,0.32)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 md:px-6">
          <SiteBrand />
          <Link href="/" className="btn btn-secondary btn-sm shrink-0 rounded-xl">
            ← Home
          </Link>
        </div>
      </nav>
      {/* Where the "skip to content" link in the root layout lands. */}
      <span id="content" tabIndex={-1} />

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 pb-16 pt-28 md:pt-32">
        {children}
      </div>

      <footer className="relative z-10 border-t border-white/10 px-6 py-8 text-center text-sm text-slate-400">
        © 2026 Kevin Huang | Kai-Chun Huang. All rights reserved.
      </footer>
    </main>
  );
}
