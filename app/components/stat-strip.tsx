import { words } from "./words";

export type StatStripItem = {
  value: string;
  label: string;
  highlight?: boolean;
  note?: string;
};

type StatStripProps = {
  items: StatStripItem[];
  columns?: 2 | 3 | 4;
  className?: string;
};

const columnClasses: Record<2 | 3 | 4, string> = {
  2: "grid-cols-2",
  3: "grid-cols-1 min-[420px]:grid-cols-3",
  4: "grid-cols-2 md:grid-cols-4",
};

export default function StatStrip({ items, columns, className }: StatStripProps) {
  if (items.length === 0) {
    return null;
  }

  const resolvedColumns: 2 | 3 | 4 =
    columns ?? (items.length === 2 ? 2 : items.length === 3 ? 3 : 4);

  return (
    <dl
      className={`surface-panel grid gap-px overflow-hidden bg-white/[0.08] ${columnClasses[resolvedColumns]}${
        className ? ` ${className}` : ""
      }`}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col justify-center bg-cell px-5 py-4 md:px-6 md:py-5"
        >
          <dt className="order-last mt-1.5 text-sm leading-6 text-ink-secondary">
            {words(item.label)}
            {item.note ? (
              <span className="mt-0.5 block text-sm leading-6 text-ink-muted">{item.note}</span>
            ) : null}
          </dt>
          <dd
            className={`stat-value whitespace-nowrap text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${
              resolvedColumns === 4 ? "lg:text-4xl" : "md:text-4xl"
            } ${item.highlight ? "text-[var(--gold-text)]" : "text-ink"}`}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
