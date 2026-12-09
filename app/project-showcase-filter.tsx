"use client";

import { useState } from "react";
import Arrow from "./arrow-icon";
import BarMetric from "./components/bar-metric";
import { EmptyState } from "./components/ui-feedback";
import FilterChips from "./filter-chips";
import { isExternalHref } from "../lib/ui";
import SmartLink from "./smart-link";

export type MoreProjectCategory = "research" | "tools";

export type MoreProjectPaper = {
  venue: string;
  title: string;
};

export type MoreProject = {
  eyebrow: string;
  category: MoreProjectCategory;
  title: string;
  summary: string;
  highlight: string;
  /** Shown beside the eyebrow in the amber used for awards across the site. */
  award?: string;
  paper?: MoreProjectPaper;
  /** Spans the full row and gets the award tint. */
  featured?: boolean;
  /** Headline number shown beside a featured card's text. */
  stat?: { value: string; label: string };
  /** Optional visual progress comparison bar (e.g. distillation gain). */
  comparison?: {
    label: string;
    valueText: string;
    percent: number;
    secondaryPercent?: number;
    secondaryText?: string;
    deltaText?: string;
  };
  link: { label: string; href: string };
};

type FilterValue = "all" | MoreProjectCategory;

type ProjectShowcaseFilterProps = {
  items: MoreProject[];
};

const filterOptions: { id: FilterValue; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "research", label: "NLP & LLM 研究" },
  { id: "tools", label: "工具與資料分析" },
];

export default function ProjectShowcaseFilter({ items }: ProjectShowcaseFilterProps) {
  const [selected, setSelected] = useState<FilterValue>("all");

  const filtered = selected === "all" ? items : items.filter((item) => item.category === selected);

  const gridClass =
    selected === "tools" ? "grid gap-4 sm:grid-cols-2" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div>
      <FilterChips
        heading="More research & projects"
        label="篩選其他研究與專案"
        options={filterOptions}
        selected={selected}
        onSelect={setSelected}
        items={items}
        kindOf={(item) => item.category}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="目前沒有符合條件的作品"
          description="可以切換其他分類，或重設回全部研究與專案。"
          actionLabel={selected !== "all" ? "顯示全部" : undefined}
          onAction={selected !== "all" ? () => setSelected("all") : undefined}
        />
      ) : (
        <div className={gridClass}>
          {filtered.map((project) => {
            const external = isExternalHref(project.link.href);
            const spanClass = project.featured
              ? "sm:col-span-2 lg:col-span-3"
              : project.paper
                ? selected === "research"
                  ? "sm:col-span-2 lg:col-span-3"
                  : "sm:col-span-2 lg:col-span-1"
                : "";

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
                  {project.title}
                </h4>

                <p className="mt-2 max-w-[44em] text-sm leading-6 text-ink-secondary">{project.summary}</p>

                {project.paper ? (
                  <p className="mt-4 max-w-[42em] border-l-2 border-line-default pl-3 text-sm leading-6 text-ink-muted">
                    <span className="font-semibold text-ink">論文｜{project.paper.venue}</span>
                    <span className="block">{project.paper.title}</span>
                  </p>
                ) : null}

                {!project.stat ? (
                  <p className="mt-4 font-mono text-sm font-semibold tabular-nums text-ink">
                    {project.highlight}
                  </p>
                ) : null}

                <span className="link-arrow mt-auto pt-5">
                  {project.link.label} <Arrow kind={external ? "external" : "right"} />
                </span>
              </>
            );

            return (
              <SmartLink
                key={project.title}
                href={project.link.href}
                data-tone={project.featured ? "amber" : undefined}
                className={`surface-card-interactive pressable motion-reduce-transform group h-full rounded-2xl p-5 md:p-6 ${
                  project.featured
                    ? `grid items-center gap-6 border-amber-400/30 bg-[linear-gradient(155deg,rgba(251,191,36,0.08),rgba(18,18,21,0.96)_58%)] md:grid-cols-[minmax(0,1fr)_21rem] md:gap-8 ${spanClass}`
                    : `flex flex-col ${spanClass}`
                }`}
              >
                {project.featured ? <div className="flex h-full min-w-0 flex-col">{text}</div> : text}

                {project.stat ? (
                  <div className="rounded-xl border border-amber-400/20 bg-cell p-4 md:p-5">
                    <p className="stat-value text-4xl font-semibold tracking-tight tabular-nums text-[var(--gold-text)] md:text-5xl">
                      {project.stat.value}
                    </p>
                    <p className="mt-1.5 text-sm leading-6 text-ink-secondary">{project.stat.label}</p>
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
      )}
    </div>
  );
}
