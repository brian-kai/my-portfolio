import PageSkeleton from "./page-skeleton";
import { Block, Brand, Button, Heading, TextLines } from "./parts";

type SubpageLook = {
  /** The page's SubpageFrame theme and width (app/subpage-frame.tsx). */
  amber?: boolean;
  wide?: boolean;
  /** The shape of the photo beside the hero's text; without one the text runs across the column. */
  photo?: "landscape" | "portrait";
};

/**
 * A detail page's frame (fixed bar, one centred column) and the usual hero, a section under it. The
 * pages that differ say how in their loading.tsx; tests/e2e/skeleton.e2e.mjs compares them all.
 */
export default function SubpageSkeleton({ amber, wide, photo }: SubpageLook) {
  const width = wide ? "max-w-7xl" : "max-w-6xl";
  const hero = (
    <div className="min-w-0">
      <p className={`${photo ? "" : "mt-6 "}flex min-h-8 items-center mono-label`}>
        <TextLines text="Case study · Research" />
      </p>
      <div className="page-title mt-4 max-w-4xl bg-none">
        <TextLines text="頁面標題與主題" />
      </div>
      <p className="lead mt-5 max-w-3xl">
        <TextLines text="說明作品或經歷要解決的問題、使用的方法，以及最後得到的成果，讓人先看懂重點，再看細節；字數與各頁的簡介相近。" />
      </p>
      <div className={`surface-panel mt-8 grid gap-px overflow-hidden bg-white/[0.08] ${photo ? "grid-cols-1 min-[420px]:grid-cols-3" : "grid-cols-2 md:grid-cols-4"}`}>
        {(photo ? [1, 2, 3] : [1, 2, 3, 4]).map((stat) => (
          <div key={stat} className="bg-cell px-5 py-4 md:px-6 md:py-5">
            <div className={`text-2xl font-semibold tracking-tight text-ink sm:text-3xl ${photo ? "md:text-4xl" : "lg:text-4xl"}`}>
              <TextLines text="000" />
            </div>
            <div className="mt-1.5 text-sm leading-6 text-ink-secondary">
              <TextLines text="數據說明" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <PageSkeleton amber={amber}>
      <div className="top-bar">
        <div className={`mx-auto flex items-center justify-between gap-3 px-4 py-3 md:px-6 ${width}`} data-skeleton="bar">
          <Block className="h-10 w-10 shrink-0 rounded-[var(--radius-md)] lg:hidden" />
          <Brand />
          <Button label="← Projects" className="btn-sm shrink-0 lg:hidden" />
          <div className="hidden items-center gap-2 lg:flex xl:gap-3">
            <Block className="h-10 w-96 rounded-full" />
            <Button label="← Projects" className="btn-sm shrink-0" />
            <Button label="Resume" arrow="external" className="btn-sm shrink-0" />
          </div>
        </div>
      </div>

      <div className={`relative mx-auto ${width} px-5 pb-21 pt-28 sm:px-6 md:pb-24 md:pt-32`} data-skeleton="column">
        <p className={`flex min-h-6 items-center text-sm font-medium text-ink-muted ${photo ? "mb-6" : ""}`}>
          <TextLines text="Home / Projects / Case study" />
        </p>
        {photo ? (
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
            {hero}
            <Block
              className={`rounded-2xl ${photo === "portrait" ? "mx-auto aspect-[4/5] w-full max-w-sm lg:max-w-none" : "aspect-[4/3] w-full"}`}
            />
          </div>
        ) : (
          hero
        )}

        <div className="section-divider mt-14 pt-14 md:mt-16 md:pt-16">
          <Heading eyebrow="Overview" title="章節標題" />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <Block className="h-56 rounded-[var(--radius-card)]" />
            <Block className="h-56 rounded-[var(--radius-card)]" />
            <Block className="h-56 rounded-[var(--radius-card)]" />
          </div>
        </div>
      </div>
    </PageSkeleton>
  );
}
