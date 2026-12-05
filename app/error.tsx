"use client";

import Link from "next/link";
import { useEffect } from "react";
import Arrow from "./arrow-icon";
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
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_16%_18%,rgba(16,185,129,0.13),transparent_28%),radial-gradient(circle_at_84%_10%,rgba(245,158,11,0.08),transparent_24%),linear-gradient(180deg,#070a0d_0%,#0a0f12_48%,#070a0d_100%)]" />
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(148,163,184,0.055)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.045)_1px,transparent_1px)] bg-[size:64px_64px]" />

      <nav className="z-nav fixed inset-x-0 top-0 border-b border-white/10 bg-[#070a0d]/98 shadow-[0_18px_48px_rgba(0,0,0,0.32)] backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 md:px-6">
          <SiteBrand />
          <Link href="/" className="btn btn-secondary btn-sm shrink-0">
            ← Home
          </Link>
        </div>
      </nav>
      {/* Where the "skip to content" link in the root layout lands. */}
      <span id="content" tabIndex={-1} />

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 pb-16 pt-28 md:pt-32">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
          Unexpected Error
        </p>
        <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight md:text-5xl">
          頁面載入時發生錯誤
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
          系統暫時遇到非預期的狀況，無法順利顯示這個頁面。請重新嘗試載入，或先回到首頁繼續瀏覽其他作品與經歷。
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="button" onClick={() => reset()} className="btn btn-primary btn-lg">
            重新嘗試
          </button>
          <Link href="/" className="btn btn-secondary btn-lg">
            回首頁 <Arrow />
          </Link>
        </div>
      </div>

      <footer className="relative z-10 border-t border-white/10 px-6 py-8 text-center text-sm text-slate-400">
        © 2026 Kevin Huang | Kai-Chun Huang. All rights reserved.
      </footer>
    </main>
  );
}
