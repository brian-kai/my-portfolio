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
      <h3 className="mono-label">{heading}</h3>

      <div
        role="group"
        aria-label={label}
        className="segments"
      >
        {options.map((option) => {
          const isActive = selected === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(option.id)}
              className="segment"
            >
              <span>{option.label}</span>
              <span className={`font-mono text-xs font-medium tabular-nums ${isActive ? "text-accent-strong" : "text-ink-muted"}`}>
                {option.id === "all" ? items.length : items.filter((item) => kindOf(item) === option.id).length}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
