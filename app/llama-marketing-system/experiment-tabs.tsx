"use client";

import { useState } from "react";
import BarMetric from "../components/bar-metric";

export type MetricExperiment = {
  title: string;
  setup: string;
  metrics: [string, string][];
  finding: string;
};

export type HumanExperiment = {
  title: string;
  setup: string;
  scores: [string, number][];
  finding: string;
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
  metrics: [string, string][];
  expanded: boolean;
}) {
  return (
    <dl
      className={`grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 min-[360px]:grid-cols-2 ${
        expanded ? "lg:grid-cols-4" : ""
      }`}
    >
      {metrics.map(([value, label]) => (
        <div key={label} className="flex flex-col bg-[var(--bg-cell)] px-4 py-3.5">
          <dt className="order-last mt-1 text-xs leading-5 text-slate-400 sm:text-sm">{label}</dt>
          <dd
            className={`stat-value font-black text-white ${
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
      <h4 className="text-lg font-bold text-white">{experiment.title}</h4>
      <p className="mt-2 text-sm leading-6 text-slate-400">{experiment.setup}</p>
      <div className="mt-5">
        <MetricGrid metrics={experiment.metrics} expanded={expanded} />
      </div>
      <p className="mt-5 border-l-2 border-emerald-300/45 pl-3.5 text-sm leading-6 text-slate-200">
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
      <h4 className="text-lg font-bold text-white">{experiment.title}</h4>
      <p className="mt-2 text-sm leading-6 text-slate-400">{experiment.setup}</p>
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
        <p className="mt-3 text-right font-mono text-xs text-slate-400">滿分 1.00</p>
      </figure>
      <p className="mt-4 border-l-2 border-emerald-300/45 pl-3.5 text-sm leading-6 text-slate-200">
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
  const isAll = activeTab === "all";

  return (
    <div className="mt-4">
      <div
        role="tablist"
        aria-label="論文實驗結果切換"
        className="surface-inset inline-flex flex-wrap gap-1.5 rounded-xl p-1.5"
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`experiment-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls="experiment-tabpanel"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))] ${
                isSelected
                  ? "bg-[rgb(var(--accent)/0.16)] text-white shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.45)]"
                  : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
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
        aria-labelledby={`experiment-tab-${activeTab}`}
        className="mt-4"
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
