"use client";

import Link from "next/link";
import { useEffect } from "react";
import Arrow from "./arrow-icon";
import StatusPage from "./status-page";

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
    <StatusPage>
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
    </StatusPage>
  );
}
