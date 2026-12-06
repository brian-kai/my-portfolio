import Link from "next/link";

type SiteBrandProps = {
  /** Role line under the name. Pass a breakpoint class pair so it only shows where the bar has room. */
  subtitleClassName?: string;
};

/** Logo and name linking home: the same mark at the left of every page's header. */
export default function SiteBrand({ subtitleClassName = "hidden sm:block" }: SiteBrandProps) {
  return (
    <Link
      href="/"
      className="group -mx-1.5 flex min-w-0 items-center gap-3 rounded-xl px-1.5 py-1 transition hover:bg-white/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent))] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070a0d]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG logo */}
      <img
        src="/icon.svg"
        alt=""
        width={32}
        height={32}
        className="motion-reduce-transform h-8 w-8 shrink-0 rounded-lg ring-1 ring-white/10 transition duration-200 group-hover:scale-105 group-hover:ring-[rgb(var(--accent)/0.45)]"
      />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-base font-bold tracking-tight text-white">Kevin Huang</span>
        <span className={`font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[rgb(var(--accent))] ${subtitleClassName}`}>
          NLP / LLM AI Engineer
        </span>
      </span>
    </Link>
  );
}
