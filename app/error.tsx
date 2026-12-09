"use client";

import Link from "next/link";
import { useEffect } from "react";
import Arrow from "./arrow-icon";
import { AlertBanner } from "./components/ui-feedback";
import StatusPage from "./status-page";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
  unstable_retry?: () => void;
};

/** Route-level error boundary matching the obsidian portfolio aesthetic without exposing internal stack traces. */
export default function Error({ error, reset, unstable_retry }: ErrorProps) {
  useEffect(() => {
    // Log only the opaque digest (if any) rather than raw details on the client.
    if (error.digest) {
      console.error(`Application error digest: ${error.digest}`);
    }
  }, [error]);

  const handleRetry = () => {
    if (typeof unstable_retry === "function") {
      unstable_retry();
      return;
    }
    reset();
  };

  return (
    <StatusPage>
      <div className="rounded-2xl border border-line-subtle bg-surface p-6 shadow-[var(--shadow-panel)] sm:p-8 md:p-10">
        <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
          Unexpected Error
        </p>
        <h1 className="heading-gradient mt-4 text-3xl font-semibold leading-[1.16] tracking-tight md:text-5xl">
          頁面載入時發生錯誤
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-[1.8] text-ink-secondary md:text-lg">
          系統暫時遇到非預期的狀況，無法順利顯示這個頁面。請重新嘗試載入，或先回到首頁繼續瀏覽其他作品與經歷。
        </p>

        <AlertBanner tone="error" title="無法完成這次請求" className="mt-6">
          <p>此錯誤僅影響目前的頁面片段，您可以重新嘗試載入或返回首頁繼續瀏覽。</p>
          {error.digest ? (
            <p className="mt-1 font-mono text-xs font-medium text-ink-muted">Digest: {error.digest}</p>
          ) : null}
        </AlertBanner>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="button" onClick={handleRetry} className="btn btn-primary btn-lg rounded-xl">
            重新嘗試
          </button>
          <Link href="/" className="btn btn-secondary btn-lg rounded-xl">
            回首頁 <Arrow />
          </Link>
        </div>
      </div>
    </StatusPage>
  );
}
