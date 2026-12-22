import type { ComponentProps, ReactNode } from "react";
import BarMetric from "./bar-metric";

type FigurePanelProps = {
  value: string;
  /** The sentence that goes on from the figure. */
  children: ReactNode;
  /** The same figure as a bar. */
  bar: ComponentProps<typeof BarMetric>;
  /** In the accent colour, for a result of the project's own. */
  accent?: boolean;
  className: string;
};

/** One large figure, what it says, and a bar as long as it. */
export default function FigurePanel({ value, children, bar, accent = false, className }: FigurePanelProps) {
  return (
    <div
      data-reveal
      data-spotlight
      className={`surface-panel grid gap-5 p-5 md:p-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-center ${
        accent ? "border-[rgb(var(--accent)/0.22)] bg-[linear-gradient(120deg,rgb(var(--accent)/0.045),transparent_60%)]" : ""
      } ${className}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-7">
        <p className={`stat-value shrink-0 text-4xl md:text-5xl ${accent ? "text-accent" : "text-ink"}`}>{value}</p>
        <p className="text-[15px] leading-[1.75] text-ink">{children}</p>
      </div>
      <div className="surface-inset p-4">
        <BarMetric {...bar} />
      </div>
    </div>
  );
}
