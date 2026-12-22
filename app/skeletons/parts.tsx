import { phraseBreakMarks, withBreakMarks } from "../../lib/word-breaks";
import Arrow, { type ArrowKind } from "../arrow-icon";

// The placeholders the skeletons are built from. Each takes the box of the thing it stands for, so
// give it the same type and spacing classes.

/** A block: an image, an icon, a panel. `className` gives its size and corners. */
export function Block({ className }: { className: string }) {
  return <span className={`skeleton-shimmer block border border-line-subtle bg-elevated/90 ${className}`} />;
}

const marked = new Map<string, string>();

/**
 * Text: a rounded bar for each of its lines (.skeleton-text in app/styles/tokens.css). The bars come
 * from the text itself, laid out unseen as generated content, so they wrap where it will at every
 * width: between words, as words() does, or for a list of phrases between those, as phrases() does.
 */
export function TextLines({ text, className = "" }: { text: string | readonly string[]; className?: string }) {
  const key = typeof text === "string" ? text : text.join("\n");
  let content = marked.get(key);
  if (content === undefined) {
    content = typeof text === "string" ? withBreakMarks(text) : phraseBreakMarks(text);
    marked.set(key, content);
  }
  return <span data-text={content} className={`skeleton-text ${className}`} />;
}

/** A .btn, as wide as its label (and arrow) will make it. */
export function Button({ label, arrow, className }: { label: string; arrow?: ArrowKind; className: string }) {
  return (
    <span className={`btn skeleton-shimmer border-line-subtle bg-elevated/90 ${className}`}>
      <span data-text={label} className="skeleton-label" />
      {arrow ? <Arrow kind={arrow} className="invisible" /> : null}
    </span>
  );
}

/** components/BrandLogo.tsx: the mark, the name and the role. */
export function Brand() {
  return (
    <span className="-mx-1.5 inline-flex min-w-0 items-center gap-3 px-1.5 py-1">
      <Block className="h-8 w-8 shrink-0 rounded-lg" />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-base font-semibold tracking-tight text-ink">
          <TextLines text="Kevin Huang" />
        </span>
        <span className="block truncate font-mono text-xs font-medium uppercase tracking-[0.14em] text-ink-muted sm:tracking-[0.16em]">
          <TextLines text="AI Engineer" />
        </span>
      </span>
    </span>
  );
}

/** app/components/section-header.tsx: the eyebrow behind its short rule, and the title. */
export function Heading({ eyebrow, title, className }: { eyebrow: string; title: string; className?: string }) {
  return (
    <div className={className}>
      <p className="inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
        <span className="h-px w-4 shrink-0 bg-line-strong" />
        <TextLines text={eyebrow} />
      </p>
      <div className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-ink md:text-3xl">
        <TextLines text={title} />
      </div>
    </div>
  );
}
