import type { ReactNode } from "react";

/**
 * Short items joined by a separator, " · " unless given (a workflow stage's facts, a list of courses,
 * a certificate's validity and ID, an organisation and its term): a line breaks only between items
 * and never starts or ends with a separator. Each item carries its separator in front, centred in a
 * box --separator-width wide (0.75em by default, for " · " in body text; 3ch in a monospace face; 1em
 * for a full-width bar), and the lines are shifted left by that width and clipped: on one line they
 * read "a · b", and an item that moves down starts its line with the separator hidden. An item wider
 * than the line wraps inside, its later lines indented back into view. The separators keep their
 * spaces, so the text copies and reads as written; the first item has a blank, always hidden, in place
 * of one. A block: `className` sets its text (and --separator-width where the face needs another).
 */
export function joined(items: ReactNode[], className = "", separator = " · "): ReactNode {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <span className="-ml-[var(--separator-width,0.75em)] block">
        {items.map((item, index) => (
          <span key={index} className="inline-block pl-[var(--separator-width,0.75em)] -indent-[var(--separator-width,0.75em)]">
            <span className="inline-flex w-[var(--separator-width,0.75em)] justify-center indent-0 whitespace-pre">
              {index === 0 ? "" : separator}
            </span>
            {item}
          </span>
        ))}
      </span>
    </span>
  );
}
