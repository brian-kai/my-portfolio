import type { ReactNode } from "react";

type BarAccent = "emerald" | "amber" | "muted";

type BarMetricProps = {
  label: ReactNode;
  valueText: string;
  percent: number;
  secondaryPercent?: number;
  secondaryText?: ReactNode;
  deltaText?: string;
  accent?: BarAccent;
  className?: string;
};

const barColors: Record<BarAccent, string> = {
  emerald: "bg-emerald-400/90",
  amber: "bg-amber-400/90",
  muted: "bg-zinc-400",
};

const valueColors: Record<BarAccent, string> = {
  emerald: "text-emerald-300",
  amber: "text-amber-300",
  muted: "text-ink",
};

const deltaPillStyles: Record<BarAccent, string> = {
  emerald: "border-emerald-400/26 bg-emerald-400/10 text-emerald-300",
  amber: "border-amber-400/26 bg-amber-400/10 text-amber-300",
  muted: "border-line-default bg-white/[0.05] text-ink-secondary",
};

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, value));
}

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
  const primaryWidth = clampPercent(percent);
  const secondaryWidth =
    secondaryPercent !== undefined ? clampPercent(secondaryPercent) : undefined;

  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-sm font-semibold text-ink">{label}</span>
        <div className="flex items-baseline gap-2">
          {deltaText ? (
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-xs font-medium tabular-nums ${deltaPillStyles[accent]}`}
            >
              {deltaText}
            </span>
          ) : null}
          <span className={`stat-value text-lg font-semibold tracking-tight tabular-nums ${valueColors[accent]}`}>
            {valueText}
          </span>
        </div>
      </div>

      <div className="mt-2 grid gap-1.5" aria-hidden="true">
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06] ring-1 ring-inset ring-white/[0.06]">
          <div
            className={`h-full rounded-full transition-[width] duration-200 ease-out ${barColors[accent]}`}
            style={{ width: `${primaryWidth}%` }}
          />
        </div>
        {secondaryWidth !== undefined ? (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
            <div
              className="h-full rounded-full bg-zinc-500/80 transition-[width] duration-200 ease-out"
              style={{ width: `${secondaryWidth}%` }}
            />
          </div>
        ) : null}
      </div>

      {secondaryText ? (
        <p className="mt-2 text-sm leading-5 text-ink-muted tabular-nums">{secondaryText}</p>
      ) : null}
    </div>
  );
}
