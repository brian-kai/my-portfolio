"use client";

import Link from "next/link";
import { useEffect } from "react";
import Arrow from "./arrow-icon";
import PageBackdrop from "./components/page-backdrop";
import SiteBrand from "./site-brand";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/** Route-level error boundary matching the dark emerald portfolio aesthetic without exposing internal stack traces. */
export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log only the opaque digest (if any) rather than raw details on the client.
    if (error.digest) {
      console.error(`Application error digest: ${error.digest}`);
    }
  }, [error]);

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
        <div className="surface-panel rounded-2xl p-6 sm:p-8 md:p-10">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[rgb(var(--accent))]">
            Unexpected Error
          </p>
          <h1 className="mt-4 text-3xl font-black leading-tight tracking-[-0.025em] md:text-5xl">
            頁面載入時發生錯誤
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            系統暫時遇到非預期的狀況，無法順利顯示這個頁面。請重新嘗試載入，或先回到首頁繼續瀏覽其他作品與經歷。
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="button" onClick={() => reset()} className="btn btn-primary btn-lg rounded-xl">
              重新嘗試
            </button>
            <Link href="/" className="btn btn-secondary btn-lg rounded-xl">
              回首頁 <Arrow />
            </Link>
          </div>
        </div>
      </div>

      <footer className="relative z-10 border-t border-white/10 px-6 py-8 text-center text-sm text-slate-400">
        © 2026 Kevin Huang | Kai-Chun Huang. All rights reserved.
      </footer>
    </main>
  );
}
