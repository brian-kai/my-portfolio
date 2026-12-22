import { words } from "./words";

export type LabelCard = { label: string; title: string; text: string };

/** Three points side by side, each a label, a title and a sentence or two. */
export default function LabelCards({ items, className }: { items: LabelCard[]; className: string }) {
  return (
    <div className={`grid gap-4 md:grid-cols-3 ${className}`} data-reveal-group>
      {items.map(({ label, title, text }) => (
        <article key={title} className="surface-card p-5 md:p-6">
          <p className="mono-label text-accent">{label}</p>
          <h3 className="card-title mt-2">{words(title)}</h3>
          <p className="mt-2 text-[15px] leading-[1.75] text-ink-secondary">{words(text)}</p>
        </article>
      ))}
    </div>
  );
}
