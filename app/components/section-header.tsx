import { phrases, words } from "./words";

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
      <p className="inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
        <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.65)]" aria-hidden="true" />
        <span>{eyebrow}</span>
      </p>
      <h2 id={id} className="mt-3 text-2xl font-semibold leading-tight tracking-tight heading-gradient md:text-3xl">
        {words(title)}
      </h2>
      {description ? (
        <p className="text-phrase mt-3 max-w-measure text-sm leading-[1.78] text-ink-secondary md:text-[15px]">
          {phrases(description)}
        </p>
      ) : null}
    </div>
  );
}
