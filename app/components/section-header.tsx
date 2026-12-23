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
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="section-title mt-3">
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
