type TagListProps = {
  items: string[];
  label?: string;
  variant?: "default" | "accent";
  className?: string;
};

export function TagChips({ items, compact, accent }: {
  items: string[];
  compact?: boolean;
  accent?: boolean;
}) {
  const color = accent
    ? " border-[rgb(var(--accent)/0.26)] bg-[rgb(var(--accent)/0.1)] text-[rgb(var(--accent-strong))]"
    : "";
  return (
    <ul className={compact ? "pointer-events-none flex flex-wrap gap-1.5" : "flex flex-wrap gap-2"}>
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className={`tag-chip${color}`}>{item}</li>
      ))}
    </ul>
  );
}

export default function TagList({
  items,
  label,
  variant = "default",
  className,
}: TagListProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      {label ? (
        <p className="mb-3 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
          {label}
        </p>
      ) : null}
      <TagChips items={items} accent={variant === "accent"} />
    </div>
  );
}
