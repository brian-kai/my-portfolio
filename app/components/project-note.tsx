import { joined } from "./line-breaks";
import { words } from "./words";

export type Note = { lead: string; detail?: string };

/** A project's paper, output or scope: a bold line, then the paper's title if it has one, behind a rule. */
export default function ProjectNote({ lead, detail, color = "text-ink-muted" }: Note & { color?: string }) {
  return (
    <p className={`mt-4 max-w-measure border-l-2 border-line-default pl-3 text-sm leading-6 ${color}`}>
      {joined(lead.split(" · "), "font-semibold text-ink")}
      {detail ? <span className="block">{words(detail)}</span> : null}
    </p>
  );
}
