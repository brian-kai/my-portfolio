"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import BarMetric from "../components/bar-metric";

/** `setup`, `finding` and the metrics' labels come as nodes, their line breaks set on the server (app/components/words.tsx). */
type Experiment = { title: string; setup: ReactNode; finding: ReactNode };
export type MetricExperiment = Experiment & { metrics: [value: string, label: ReactNode][] };
export type HumanExperiment = Experiment & { scores: [string, number][] };

type ExperimentTabsProps = {
  generation: MetricExperiment;
  clustering: MetricExperiment;
  human: HumanExperiment;
};

type TabId = "all" | "generation" | "clustering" | "human";

const tabs: { id: TabId; label: string }[] = [
  { id: "all", label: "全部總覽" },
  { id: "generation", label: "實驗一：生成評估" },
  { id: "clustering", label: "實驗二：語意分群" },
  { id: "human", label: "實驗三：人工評估" },
];

/** What was tried, its figures and what they show. */
function ExperimentCard({ title, setup, finding, children }: Experiment & { children: ReactNode }) {
  return (
    <article className="surface-card flex flex-col rounded-2xl p-5 md:p-6">
      <h4 className="card-title">{title}</h4>
      <p className="mt-2 text-sm leading-6 text-ink-secondary">{setup}</p>
      {children}
      <p className="mt-5 border-l-2 border-[var(--accent-border)] pl-3.5 text-sm leading-6 text-ink">{finding}</p>
    </article>
  );
}

function MetricExperimentCard({ experiment, expanded }: { experiment: MetricExperiment; expanded: boolean }) {
  return (
    <ExperimentCard {...experiment}>
      <dl
        className={`mt-5 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line-subtle bg-white/[0.08] min-[360px]:grid-cols-2 ${
          expanded ? "lg:grid-cols-4" : ""
        }`}
      >
        {experiment.metrics.map(([value, label], index) => (
          <div key={`${value}-${index}`} className="flex flex-col bg-cell px-4 py-3.5">
            <dt className="order-last mt-1 text-sm leading-5 text-ink-muted">{label}</dt>
            <dd className={`stat-value text-ink ${value.length > 7 ? "text-lg md:text-xl" : "text-xl md:text-2xl"}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </ExperimentCard>
  );
}

function HumanExperimentCard({ experiment, expanded }: { experiment: HumanExperiment; expanded: boolean }) {
  return (
    <ExperimentCard {...experiment}>
      <figure className="mt-5">
        <figcaption className="sr-only">人工評估各指標分數（滿分 1.0）</figcaption>
        <ul className={`grid gap-3.5 ${expanded ? "sm:grid-cols-2 sm:gap-5" : ""}`}>
          {experiment.scores.map(([label, score]) => (
            <li key={label} title={`${label}：${score.toFixed(2)}`}>
              <BarMetric label={label} valueText={score.toFixed(2)} percent={score * 100} />
            </li>
          ))}
        </ul>
        <p className="-mb-1 mt-3 text-right font-mono text-sm font-medium text-ink-muted">滿分 1.00</p>
      </figure>
    </ExperimentCard>
  );
}

export default function ExperimentTabs({
  generation,
  clustering,
  human,
}: ExperimentTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const isAll = activeTab === "all";

  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1;
    const next = new Map([
      ["ArrowRight", index === last ? 0 : index + 1],
      ["ArrowLeft", index === 0 ? last : index - 1],
      ["Home", 0],
      ["End", last],
    ]).get(event.key);
    if (next === undefined) return;
    event.preventDefault();
    setActiveTab(tabs[next].id);
    event.currentTarget.parentElement?.querySelectorAll("button")[next].focus();
  };

  return (
    <div className="mt-4">
      <div
        role="tablist"
        aria-label="論文實驗結果切換"
        className="segments"
      >
        {tabs.map((tab, index) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`experiment-tab-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              aria-selected={isSelected}
              aria-controls="experiment-tabpanel"
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => moveFocus(event, index)}
              className="segment px-3.5 py-2"
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id="experiment-tabpanel"
        role="tabpanel"
        tabIndex={0}
        aria-labelledby={`experiment-tab-${activeTab}`}
        className="mt-4 rounded-2xl"
      >
        {isAll ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <MetricExperimentCard experiment={generation} expanded={false} />
            <MetricExperimentCard experiment={clustering} expanded={false} />
            <HumanExperimentCard experiment={human} expanded={false} />
          </div>
        ) : activeTab === "generation" ? (
          <MetricExperimentCard experiment={generation} expanded />
        ) : activeTab === "clustering" ? (
          <MetricExperimentCard experiment={clustering} expanded />
        ) : (
          <HumanExperimentCard experiment={human} expanded />
        )}
      </div>
    </div>
  );
}
