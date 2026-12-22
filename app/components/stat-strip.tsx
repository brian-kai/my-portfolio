import { words } from "./words";

export type StatStripItem = { value: string; label: string; highlight?: boolean };

/** Two to four figures side by side, a hairline between them. */
export default function StatStrip({ items, className = "" }: { items: StatStripItem[]; className?: string }) {
  const four = items.length === 4;
  const columns = four ? "grid-cols-2 md:grid-cols-4" : items.length === 3 ? "grid-cols-1 min-[420px]:grid-cols-3" : "grid-cols-2";

  return (
    <dl className={`surface-panel grid gap-px overflow-hidden bg-white/[0.08] ${columns} ${className}`}>
      {items.map((item) => (
        <div key={item.label} className="flex flex-col justify-center bg-cell px-5 py-4 md:px-6 md:py-5">
          <dt className="order-last mt-1.5 text-sm leading-6 text-ink-secondary">{words(item.label)}</dt>
          <dd
            className={`stat-value whitespace-nowrap text-2xl font-semibold tracking-tight sm:text-3xl ${
              four ? "lg:text-4xl" : "md:text-4xl"
            } ${item.highlight ? "text-[var(--gold-text)]" : "text-ink"}`}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
