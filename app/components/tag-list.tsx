type TagsProps = { items: string[]; accent?: boolean };

export function TagChips({ items, accent, compact }: TagsProps & { compact?: boolean }) {
  const color = accent
    ? "border-[rgb(var(--accent)/0.26)] bg-[rgb(var(--accent)/0.1)] text-accent-strong"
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
        <p className="mono-label mb-3">{label}</p>
      ) : null}
      <TagChips {...tags} />
    </div>
  );
}
