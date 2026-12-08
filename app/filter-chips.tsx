/** The heading of a filterable list and its toggle chips, each showing how many items it keeps. */
export default function FilterChips<Item, Kind extends string>({
  heading,
  label,
  options,
  selected,
  onSelect,
  items,
  kindOf,
}: {
  heading: string;
  /** Accessible name of the chip group. */
  label: string;
  options: readonly { id: "all" | Kind; label: string }[];
  selected: "all" | Kind;
  onSelect: (id: "all" | Kind) => void;
  items: readonly Item[];
  kindOf: (item: Item) => Kind;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">{heading}</h3>

      <div
        role="group"
        aria-label={label}
        className="inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl border border-line-subtle bg-elevated p-1"
      >
        {options.map((option) => {
          const isActive = selected === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(option.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent)/0.75)] ${
                isActive
                  ? "bg-[var(--accent-soft)] text-[rgb(var(--accent-strong))] shadow-[inset_0_0_0_1px_var(--accent-border)]"
                  : "text-ink-secondary hover:bg-white/[0.05] hover:text-ink"
              }`}
            >
              <span>{option.label}</span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isActive ? "text-[rgb(var(--accent-strong))]" : "text-ink-muted"
                }`}
              >
                {option.id === "all" ? items.length : items.filter((item) => kindOf(item) === option.id).length}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
