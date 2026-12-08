type BarAccent = "emerald" | "amber" | "muted";

type BarMetricProps = {
  label: string;
  valueText: string;
  percent: number;
  secondaryPercent?: number;
  secondaryText?: string;
  deltaText?: string;
  accent?: BarAccent;
  className?: string;
};

const barColors: Record<BarAccent, string> = {
  emerald: "bg-emerald-300",
  amber: "bg-amber-300",
  muted: "bg-slate-400",
};

const valueColors: Record<BarAccent, string> = {
  emerald: "text-emerald-300",
  amber: "text-amber-300",
  muted: "text-slate-200",
};

const deltaPillStyles: Record<BarAccent, string> = {
  emerald: "border-emerald-300/30 bg-emerald-300/10 text-emerald-200",
  amber: "border-amber-300/30 bg-amber-300/10 text-amber-200",
  muted: "border-white/15 bg-white/[0.06] text-slate-300",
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
        <span className="text-sm font-semibold text-slate-200">{label}</span>
        <div className="flex items-baseline gap-2">
          {deltaText ? (
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${deltaPillStyles[accent]}`}
            >
              {deltaText}
            </span>
          ) : null}
          <span className={`stat-value text-lg font-black tabular-nums ${valueColors[accent]}`}>
            {valueText}
          </span>
        </div>
      </div>

      <div className="mt-2 grid gap-1.5" aria-hidden="true">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className={`h-full rounded-full ${barColors[accent]}`}
            style={{ width: `${primaryWidth}%` }}
          />
        </div>
        {secondaryWidth !== undefined ? (
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-slate-500"
              style={{ width: `${secondaryWidth}%` }}
            />
          </div>
        ) : null}
      </div>

      {secondaryText ? (
        <p className="mt-1.5 text-sm leading-5 text-slate-400 tabular-nums">{secondaryText}</p>
      ) : null}
    </div>
  );
}
