import Link from "next/link";

type BrandLogoProps = {
  className?: string;
};

/** Shared brand mark and wordmark linking home; uses fixed Emerald accent across all themes. */
export default function BrandLogo({ className = "" }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className={`group -mx-1.5 inline-flex min-w-0 items-center gap-3 rounded-lg px-1.5 py-1 transition-colors duration-150 hover:bg-white/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] ${className}`.trim()}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG logo */}
      <img
        src="/icon.svg"
        alt=""
        width={32}
        height={32}
        className="motion-reduce-transform h-8 w-8 shrink-0 rounded-lg ring-1 ring-white/15 transition duration-200 group-hover:scale-105 group-hover:ring-emerald-400/50"
      />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-base font-semibold tracking-tight text-ink">Kevin Huang</span>
        <span className="block truncate font-mono text-xs font-medium uppercase tracking-[0.14em] text-emerald-400 sm:tracking-[0.16em]">
          AI Engineer
        </span>
      </span>
    </Link>
  );
}
