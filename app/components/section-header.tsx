type SectionHeaderProps = {
  eyebrow: string;
  title: string;
  description?: string;
  id?: string;
  className?: string;
};

export default function SectionHeader({
  eyebrow,
  title,
  description,
  id,
  className,
}: SectionHeaderProps) {
  return (
    <div className={className}>
      <p className="inline-flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[rgb(var(--accent))]">
        <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.65)]" aria-hidden="true" />
        <span>{eyebrow}</span>
      </p>
      <h2 id={id} className="mt-3 text-2xl font-bold tracking-[-0.025em] text-ink md:text-3xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-3 max-w-3xl text-sm leading-7 text-ink-secondary md:text-[15px]">
          {description}
        </p>
      ) : null}
    </div>
  );
}
