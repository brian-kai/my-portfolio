import type { ComponentProps } from "react";
import Arrow, { arrowFor } from "./arrow-icon";
import AwardPill from "./components/award-pill";
import BarMetric from "./components/bar-metric";
import { joined } from "./components/line-breaks";
import ProjectNote, { type Note } from "./components/project-note";
import { words } from "./components/words";
import type { Href } from "./site-links";
import SmartLink from "./smart-link";

export type MoreProject = {
  eyebrow: string;
  title: string;
  summary: string;
  /** Its paper or, without one, its output or scope. */
  note: Note;
  link: { label: string; href: Href };
} & (
  | {
      featured: true;
      award: string;
      /** Its main figure, and the bar that sets it against the figure before. */
      stat: { value: string; label: string };
      comparison: ComponentProps<typeof BarMetric>;
    }
  | {
      featured?: false;
      highlight: string;
      /** Across the row, as the featured one is; the others pair up. */
      wide?: boolean;
    }
);

type MoreProjectsProps = {
  heading: string;
  items: MoreProject[];
};

/**
 * The research and projects below the two main cards. There are only a few, so they are listed
 * without a filter, two to a row from sm (three would be too narrow beside the homepage's sidebar).
 * Every card has a note, so the two cards of a row end about level above their links.
 */
export default function MoreProjects({ heading, items }: MoreProjectsProps) {
  return (
    <div>
      <h3 className="mono-label mb-5">{heading}</h3>

      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((project) => {
          const { featured, link } = project;
          const action = (
            <>
              {link.label} <Arrow kind={arrowFor(link.href)} />
            </>
          );

          const text = (
            <>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="mono-label">{project.eyebrow}</span>
                {featured ? <AwardPill>{project.award}</AwardPill> : null}
              </div>

              <h4 className={`card-title mt-3 leading-snug ${featured ? "text-xl md:text-2xl" : ""}`}>{words(project.title)}</h4>

              <p className="mt-2 max-w-[44em] text-sm leading-6 text-ink-secondary">{words(project.summary)}</p>

              <ProjectNote {...project.note} />

              {featured ? (
                <div className="mt-auto pt-5">
                  <span className="btn btn-secondary btn-in-card w-full sm:w-auto">{action}</span>
                </div>
              ) : (
                <>
                  <p className="mt-4 font-mono text-sm font-semibold tabular-nums text-ink">
                    {joined(project.highlight.split(" · "), "[--separator-width:1.8em]")}
                  </p>
                  <span className="link-arrow mt-auto pt-4">{action}</span>
                </>
              )}
            </>
          );

          return (
            <SmartLink
              key={project.title}
              href={link.href}
              data-tone={featured ? "amber" : undefined}
              className={`surface-card-interactive pressable group h-full rounded-2xl p-5 md:p-6 ${
                featured
                  ? "grid items-center gap-6 border-amber-400/30 bg-[linear-gradient(155deg,rgba(251,191,36,0.08),rgba(18,18,21,0.96)_58%)] md:grid-cols-[minmax(0,1fr)_21rem] md:gap-8 lg:grid-cols-1 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_17rem] xl:gap-8"
                  : "flex flex-col"
              } ${featured || project.wide ? "sm:col-span-2" : ""}`}
            >
              {featured ? (
                <>
                  <div className="flex h-full min-w-0 flex-col">{text}</div>
                  <div className="rounded-xl border border-amber-400/20 bg-cell p-4 md:p-5">
                    <p className="stat-value text-4xl text-[var(--gold-text)] md:text-5xl">{project.stat.value}</p>
                    <p className="mt-1.5 text-sm leading-6 text-ink-secondary">{words(project.stat.label)}</p>
                    <BarMetric {...project.comparison} accent="amber" className="mt-4 border-t border-line-subtle pt-3.5" />
                  </div>
                </>
              ) : (
                text
              )}
            </SmartLink>
          );
        })}
      </div>
    </div>
  );
}
