type TagsProps = { items: string[]; accent?: boolean };

export function TagChips({ items, accent, compact }: TagsProps & { compact?: boolean }) {
  const color = accent
    ? "border-[rgb(var(--accent)/0.26)] bg-[rgb(var(--accent)/0.1)] text-[rgb(var(--accent-strong))]"
    : "";
  return (
    <ul className={compact ? "pointer-events-none flex flex-wrap gap-1.5" : "flex flex-wrap gap-2"}>
      {items.map((item) => (
        <li key={item} className={`tag-chip ${color}`}>{item}</li>
      ))}
    </ul>
  );
}

export default function TagList({ label, className, ...tags }: TagsProps & { label?: string; className?: string }) {
  return (
    <div className={className}>
      {label ? (
        <p className="mb-3 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">{label}</p>
      ) : null}
      <TagChips {...tags} />
    </div>
  );
}
