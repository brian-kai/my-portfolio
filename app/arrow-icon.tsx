import { isExternalHref } from "../lib/ui";
import Icon from "./components/icons";

export type ArrowKind = "right" | "external" | "down";

/** Links leaving the site (or opening a file) get the ↗ arrow; everything else points right. */
export function arrowFor(href: string): ArrowKind {
  return isExternalHref(href) ? "external" : "right";
}

/**
 * One arrow shape for every link and button. It nudges in its direction when the
 * surrounding link, button or .group card is hovered (see .arrow-icon in app/styles/buttons-accent.css).
 */
export default function Arrow({ kind = "right", className = "" }: { kind?: ArrowKind; className?: string }) {
  return <Icon name={kind} className={`arrow-icon ${className}`.trimEnd()} />;
}
