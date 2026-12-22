import Arrow from "./arrow-icon";
import BarMetric from "./components/bar-metric";
import { joined } from "./components/line-breaks";
import { words } from "./components/words";
import { isExternalHref } from "../lib/ui";
import type { Href } from "./site-links";
import SmartLink from "./smart-link";

export type MoreProjectPaper = {
  venue: string;
  title: string;
};

/** A project's core output or technical scope, for cards without a paper: shown as "label｜title", then `detail`. */
export type MoreProjectScope = {
  label: string;
  title: string;
  detail: string;
};

export type MoreProject = {
  eyebrow: string;
  title: string;
  summary: string;
  /** Shown beside the eyebrow in the amber used for awards across the site. */
  award?: string;
  /** Optional visual progress comparison bar (e.g. distillation gain). */
  comparison?: {
    label: string;
    valueText: string;
    percent: number;
    secondaryPercent?: number;
    secondaryText?: string;
    deltaText?: string;
  };
  link: { label: string; href: Href };
} & (
  | { paper: MoreProjectPaper; scope?: never }
  | { scope: MoreProjectScope; paper?: never }
) & (
  | { featured: true; stat: { value: string; label: string }; highlight?: never }
  | { featured?: false; stat?: never; highlight: string }
);

type MoreProjectsProps = {
  heading: string;
  items: MoreProject[];
};

/** Which grid columns a card takes: the featured one and a paper card span the row; the others pair up. */
function spanClass(project: MoreProject) {
  if (project.featured || project.paper) return "sm:col-span-2";
  return "";
}

/** A left-ruled note under the summary: a bold `lead` line, then `detail` in the muted tone. */
function NoteBox({ lead, detail }: { lead: string; detail: string }) {
  return (
    <p className="mt-4 max-w-[42em] border-l-2 border-line-default pl-3 text-sm leading-6 text-ink-muted">
      {joined(lead.split(" · "), "font-semibold text-ink")}
      <span className="block">{words(detail)}</span>
    </p>
  );
}

/**
 * The research and projects below the two main cards. There are only a few, so they are listed
 * without a filter, two to a row from sm (three would be too narrow beside the homepage's sidebar):
 * the featured card and the paper card across the row, the other two side by side. A card without a
 * paper gets a `scope` note in its place, so the two cards of a row end about level above their links.
 */
export default function MoreProjects({ heading, items }: MoreProjectsProps) {
  return (
    <div>
      <h3 className="mb-5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">{heading}</h3>

      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((project) => {
          const external = isExternalHref(project.link.href);

          const text = (
            <>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                  {project.eyebrow}
                </span>
                {project.award ? (
                  <span className="inline-flex items-center rounded-md border border-amber-300/35 bg-amber-300/10 px-2.5 py-0.5 text-sm font-semibold text-amber-200">
                    ★ {project.award}
                  </span>
                ) : null}
              </div>

              <h4
                className={`mt-3 font-semibold leading-snug tracking-tight text-ink ${
                  project.featured ? "text-xl md:text-2xl" : "text-lg"
                }`}
              >
                {words(project.title)}
              </h4>

              <p className="mt-2 max-w-[44em] text-sm leading-6 text-ink-secondary">{words(project.summary)}</p>

              {project.paper ? <NoteBox lead={`論文｜${project.paper.venue}`} detail={project.paper.title} /> : null}

              {project.scope ? (
                <NoteBox lead={`${project.scope.label}｜${project.scope.title}`} detail={project.scope.detail} />
              ) : null}

              {!project.stat ? (
                <p className="mt-4 font-mono text-sm font-semibold tabular-nums text-ink">
                  {project.highlight.includes(" · ") ? joined(project.highlight.split(" · "), "[--separator-width:1.8em]") : project.highlight}
                </p>
              ) : null}

              {project.featured ? (
                <div className="mt-auto pt-5">
                  <span className="btn btn-secondary btn-in-card w-full sm:w-auto">
                    {project.link.label} <Arrow kind={external ? "external" : "right"} />
                  </span>
                </div>
              ) : (
                <span className="link-arrow mt-auto pt-4">
                  {project.link.label} <Arrow kind={external ? "external" : "right"} />
                </span>
              )}
            </>
          );

          return (
            <SmartLink
              key={project.title}
              href={project.link.href}
              data-tone={project.featured ? "amber" : undefined}
              className={`surface-card-interactive pressable motion-reduce-transform group h-full rounded-2xl p-5 md:p-6 ${
                project.featured
                  ? "grid items-center gap-6 border-amber-400/30 bg-[linear-gradient(155deg,rgba(251,191,36,0.08),rgba(18,18,21,0.96)_58%)] md:grid-cols-[minmax(0,1fr)_21rem] md:gap-8 lg:grid-cols-1 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_17rem] xl:gap-8"
                  : "flex flex-col"
              } ${spanClass(project)}`}
            >
              {project.featured ? <div className="flex h-full min-w-0 flex-col">{text}</div> : text}

              {project.stat ? (
                <div className="rounded-xl border border-amber-400/20 bg-cell p-4 md:p-5">
                  <p className="stat-value text-4xl font-semibold tracking-tight tabular-nums text-[var(--gold-text)] md:text-5xl">
                    {project.stat.value}
                  </p>
                  <p className="mt-1.5 text-sm leading-6 text-ink-secondary">{words(project.stat.label)}</p>
                  {project.comparison ? (
                    <BarMetric
                      label={project.comparison.label}
                      valueText={project.comparison.valueText}
                      percent={project.comparison.percent}
                      secondaryPercent={project.comparison.secondaryPercent}
                      secondaryText={project.comparison.secondaryText}
                      deltaText={project.comparison.deltaText}
                      accent="amber"
                      className="mt-4 border-t border-line-subtle pt-3.5"
                    />
                  ) : null}
                </div>
              ) : null}
            </SmartLink>
          );
        })}
      </div>
    </div>
  );
}
