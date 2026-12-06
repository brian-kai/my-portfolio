type TagListProps = {
  items: string[];
  label?: string;
  variant?: "default" | "accent";
  className?: string;
};

export default function TagList({
  items,
  label,
  variant = "default",
  className,
}: TagListProps) {
  if (items.length === 0) {
    return null;
  }

  const accentClass =
    variant === "accent"
      ? " border-[rgb(var(--accent)/0.3)] bg-[rgb(var(--accent)/0.08)] text-[rgb(var(--accent))]"
      : "";

  return (
    <div className={className}>
      {label ? (
        <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
          {label}
        </p>
      ) : null}
      <ul className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} className={`tag-chip${accentClass}`}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
