import { Skeleton } from "./components/ui-feedback";

/** Route-level Suspense fallback matching the fixed header height and obsidian canvas without layout jank. */
export default function Loading() {
  return (
    <main aria-busy="true" aria-label="載入頁面內容" className="relative min-h-screen overflow-x-hidden bg-canvas text-ink">
      <span className="sr-only">載入內容中...</span>

      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[var(--z-nav)] h-16 border-b border-line-subtle bg-[var(--bg-nav)] backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[82rem] items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-24 rounded" />
              <Skeleton className="hidden h-2.5 w-32 rounded sm:block" />
            </div>
          </div>
          <Skeleton className="hidden h-9 w-80 rounded-full lg:block" />
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>

      {/* Preserve skip-link landmark target while segment streams in. */}
      <span id="content" tabIndex={-1} />

      <div aria-hidden="true" className="mx-auto max-w-[82rem] px-6 pb-20 pt-28 md:pt-32">
        <section className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-5 lg:col-span-7">
            <Skeleton className="h-6 w-40 rounded-full" />
            <div className="space-y-3 pt-1">
              <Skeleton className="h-10 w-11/12 max-w-xl sm:h-12" />
              <Skeleton className="h-10 w-3/4 max-w-md sm:h-12" />
            </div>
            <div className="space-y-2.5 pt-2">
              <Skeleton className="h-4 w-full max-w-2xl rounded" />
              <Skeleton className="h-4 w-5/6 max-w-xl rounded" />
            </div>
            <div className="flex flex-wrap gap-3 pt-3">
              <Skeleton className="h-12 w-32 rounded-xl" />
              <Skeleton className="h-12 w-32 rounded-xl" />
            </div>
          </div>

          <div className="rounded-2xl border border-line-subtle bg-surface p-5 sm:p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-3 border-b border-line-subtle pb-4">
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="h-4 w-16 rounded" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Skeleton className="h-24 rounded-xl" />
              <Skeleton className="h-24 rounded-xl" />
              <Skeleton className="h-24 rounded-xl" />
              <Skeleton className="h-24 rounded-xl" />
            </div>
          </div>
        </section>

        <section className="mt-16 border-t border-line-subtle pt-12">
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-8 w-56 rounded-lg" />
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-56 rounded-2xl" />
            <Skeleton className="h-56 rounded-2xl" />
            <Skeleton className="h-56 rounded-2xl md:col-span-2 lg:col-span-1" />
          </div>
        </section>
      </div>
    </main>
  );
}
