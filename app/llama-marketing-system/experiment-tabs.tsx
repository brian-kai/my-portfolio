"use client";

import { useRef, useState, type ReactNode } from "react";
import BarMetric from "../components/bar-metric";

/** `setup`, `finding` and the metrics' labels come as nodes, their line breaks set on the server (app/components/words.tsx). */
export type MetricExperiment = {
  title: string;
  setup: ReactNode;
  metrics: [value: string, label: ReactNode][];
  finding: ReactNode;
};

export type HumanExperiment = {
  title: string;
  setup: ReactNode;
  scores: [string, number][];
  finding: ReactNode;
};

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

function MetricGrid({
  metrics,
  expanded,
}: {
  metrics: MetricExperiment["metrics"];
  expanded: boolean;
}) {
  return (
    <dl
      className={`grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line-subtle bg-white/[0.08] min-[360px]:grid-cols-2 ${
        expanded ? "lg:grid-cols-4" : ""
      }`}
    >
      {metrics.map(([value, label]) => (
        <div key={value} className="flex flex-col bg-cell px-4 py-3.5">
          <dt className="order-last mt-1 text-sm leading-5 text-ink-muted">{label}</dt>
          <dd
            className={`stat-value font-semibold tracking-tight text-ink ${
              value.length > 7 ? "text-lg md:text-xl" : "text-xl md:text-2xl"
            }`}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function MetricExperimentCard({
  experiment,
  expanded,
}: {
  experiment: MetricExperiment;
  expanded: boolean;
}) {
  return (
    <article className="surface-card flex flex-col rounded-2xl p-5 md:p-6">
      <h4 className="text-lg font-semibold tracking-tight text-ink">{experiment.title}</h4>
      <p className="mt-2 text-sm leading-6 text-ink-secondary">{experiment.setup}</p>
      <div className="mt-5">
        <MetricGrid metrics={experiment.metrics} expanded={expanded} />
      </div>
      <p className="mt-5 border-l-2 border-[var(--accent-border)] pl-3.5 text-sm leading-6 text-ink">
        {experiment.finding}
      </p>
    </article>
  );
}

function HumanExperimentCard({
  experiment,
  expanded,
}: {
  experiment: HumanExperiment;
  expanded: boolean;
}) {
  return (
    <article className="surface-card flex flex-col rounded-2xl p-5 md:p-6">
      <h4 className="text-lg font-semibold tracking-tight text-ink">{experiment.title}</h4>
      <p className="mt-2 text-sm leading-6 text-ink-secondary">{experiment.setup}</p>
      <figure className="mt-5">
        <figcaption className="sr-only">人工評估各指標分數（滿分 1.0）</figcaption>
        <ul className={`grid gap-3.5 ${expanded ? "sm:grid-cols-2 sm:gap-5" : ""}`}>
          {experiment.scores.map(([label, score]) => (
            <li key={label} title={`${label}：${score.toFixed(2)}`}>
              <BarMetric
                label={label}
                valueText={score.toFixed(2)}
                percent={score * 100}
                accent="emerald"
              />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-right font-mono text-sm font-medium text-ink-muted">滿分 1.00</p>
      </figure>
      <p className="mt-4 border-l-2 border-[var(--accent-border)] pl-3.5 text-sm leading-6 text-ink">
        {experiment.finding}
      </p>
    </article>
  );
}

export default function ExperimentTabs({
  generation,
  clustering,
  human,
}: ExperimentTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const isAll = activeTab === "all";

  const focusTab = (index: number) => {
    const nextTab = tabs[index];
    if (!nextTab) return;
    setActiveTab(nextTab.id);
    tabRefs.current[index]?.focus();
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        focusTab((index + 1) % tabs.length);
        break;
      case "ArrowLeft":
        event.preventDefault();
        focusTab((index - 1 + tabs.length) % tabs.length);
        break;
      case "Home":
        event.preventDefault();
        focusTab(0);
        break;
      case "End":
        event.preventDefault();
        focusTab(tabs.length - 1);
        break;
      default:
        break;
    }
  };

  return (
    <div className="mt-4">
      <div
        role="tablist"
        aria-label="論文實驗結果切換"
        className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-line-subtle bg-elevated p-1"
      >
        {tabs.map((tab, index) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`experiment-tab-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              aria-selected={isSelected}
              aria-controls="experiment-tabpanel"
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent))] ${
                isSelected
                  ? "bg-[rgb(var(--accent)/0.1)] text-ink shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.26)]"
                  : "text-ink-secondary hover:bg-white/[0.05] hover:text-ink"
              }`}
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
        className="mt-4 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent)/0.75)]"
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
