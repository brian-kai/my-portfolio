import type { ReactNode } from "react";

const accents = {
  emerald: { bar: "bg-emerald-400/90", value: "text-emerald-300", delta: "border-emerald-400/26 bg-emerald-400/10 text-emerald-300" },
  amber: { bar: "bg-amber-400/90", value: "text-amber-300", delta: "border-amber-400/26 bg-amber-400/10 text-amber-300" },
  muted: { bar: "bg-zinc-400", value: "text-ink", delta: "border-line-default bg-white/[0.05] text-ink-secondary" },
};

type BarMetricProps = {
  label: ReactNode;
  valueText: string;
  percent: number;
  /** A thinner bar under the first, to compare it with. */
  secondaryPercent?: number;
  secondaryText?: ReactNode;
  deltaText?: string;
  accent?: keyof typeof accents;
  className?: string;
};

/** A figure with its name, and a bar as long as its share of 100. */
export default function BarMetric({
  label,
  valueText,
  percent,
  secondaryPercent,
  secondaryText,
  deltaText,
  accent = "emerald",
  className,
}: BarMetricProps) {
  const color = accents[accent];

  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-sm font-semibold text-ink">{label}</span>
        <div className="flex items-baseline gap-2">
          {deltaText ? (
            <span className={`rounded-md border px-2 py-0.5 font-mono text-xs font-medium tabular-nums ${color.delta}`}>
              {deltaText}
            </span>
          ) : null}
          <span className={`stat-value text-lg ${color.value}`}>{valueText}</span>
        </div>
      </div>

      <div className="mt-2 grid gap-1.5" aria-hidden="true">
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06] ring-1 ring-inset ring-white/[0.06]">
          <div className={`h-full rounded-full ${color.bar}`} style={{ width: `${percent}%` }} />
        </div>
        {secondaryPercent === undefined ? null : (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
            <div className="h-full rounded-full bg-zinc-500/80" style={{ width: `${secondaryPercent}%` }} />
          </div>
        )}
      </div>

      {secondaryText ? <p className="mt-2 text-sm leading-5 text-ink-muted tabular-nums">{secondaryText}</p> : null}
    </div>
  );
}
