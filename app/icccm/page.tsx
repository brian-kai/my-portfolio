import type { Metadata } from "next";
import BarMetric from "../components/bar-metric";
import Breadcrumb from "../components/breadcrumb";
import PageBackdrop from "../components/page-backdrop";
import SectionHeader from "../components/section-header";
import StatStrip, { type StatStripItem } from "../components/stat-strip";
import TagList from "../components/tag-list";
import ImageLightboxGallery from "../image-lightbox-gallery";
import PageReveal from "../page-reveal";
import SubpageFooter from "../subpage-footer";
import SubpageNav from "../subpage-nav";

import proofPage1 from "../image/icccm-2026-acceptance-notification-page-1.png";
import proofPage2 from "../image/icccm-2026-acceptance-notification-page-2.png";

const paper = {
  title: "An Objective Essay Scoring and Commentary Generation System with LSTM Model",
  titleZh: "以 LSTM 模型之文章客觀評分與評語生成模式",
  conference: "The 14th International Conference on Computer and Communications Management (ICCCM 2026)",
  date: "July 24–26, 2026",
  location: "Tokyo, Japan",
};

const headlineStats: StatStripItem[] = [
  { value: "0.79", label: "文本分類 F1" },
  { value: "0.790", label: "評分系統 SCC" },
  { value: "66.7%", label: "評語生成整體一致性" },
];

const problem =
  "英文作文是國高中重要考試項目之一，但現有自動作文評分（AES）系統多偏重整體分數，較少同時處理上下文關係、文章主題與即時評語回饋。";

const approach = [
  {
    index: "01",
    title: "文章客觀評分",
    text: "以分類模型與 TF-IDF 等文字特徵，針對字詞關聯性、語意相似性、主題相關性與語意分數評分。",
    methods: ["TF-IDF", "Text Classification"],
  },
  {
    index: "02",
    title: "評語生成",
    text: "結合 ELMo、Bi-LSTM 與 LSTM 分析上下文依賴，生成連貫且切合文章主題的評語。",
    methods: ["ELMo", "Bi-LSTM", "LSTM"],
  },
  {
    index: "03",
    title: "即時回饋",
    text: "串接評分與評語流程，協助學習者理解分數意義，並取得具體可行的改善建議。",
    methods: ["Feedback Loop"],
  },
];

type ExperimentMetric =
  | { kind: "bar"; label: string; valueText: string; percent: number }
  | { kind: "stat"; label: string; valueText: string };

type ExperimentCard = {
  code: string;
  title: string;
  metrics: ExperimentMetric[];
};

const experiments: ExperimentCard[] = [
  {
    code: "EXP 01",
    title: "文本分類",
    metrics: [
      { kind: "bar", label: "Precision", valueText: "0.80", percent: 80 },
      { kind: "bar", label: "Recall", valueText: "0.80", percent: 80 },
      { kind: "bar", label: "F1", valueText: "0.79", percent: 79 },
    ],
  },
  {
    code: "EXP 02",
    title: "評分系統",
    metrics: [
      { kind: "bar", label: "PCC（皮爾森相關）", valueText: "0.749", percent: 74.9 },
      { kind: "bar", label: "SCC（斯皮爾曼相關）", valueText: "0.790", percent: 79 },
    ],
  },
  {
    code: "EXP 03",
    title: "評語生成品質（問卷）",
    metrics: [
      { kind: "bar", label: "整體一致性", valueText: "66.7%", percent: 66.7 },
      { kind: "stat", label: "各指標平均分數", valueText: "> 3.5" },
    ],
  },
];

const applications = ["自主學習", "英文考試練習", "教育測驗輔助批改"];

const proofs = [
  { title: "ICCCM 2026 Acceptance Notification — Page 1", image: proofPage1 },
  { title: "ICCCM 2026 Acceptance Notification — Page 2", image: proofPage2 },
];

const icccmNavItems = [
  { label: "Overview", href: "#overview" },
  { label: "Approach", href: "#approach" },
  { label: "Results", href: "#results" },
  { label: "Proof", href: "#proof" },
];

export const metadata: Metadata = {
  title: "ICCCM 2026 · LSTM Essay Scoring",
  description:
    "Accepted for presentation at ICCCM 2026 (Tokyo): an LSTM-based objective essay scoring and commentary generation system — F1 0.79, SCC 0.790, 66.7% commentary consistency.",
};

export default function IcccmPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#070b0e] text-white [overflow-wrap:anywhere]">
      <PageBackdrop theme="emerald" />
      <PageReveal />

      <SubpageNav items={icccmNavItems} backHref="/#projects" backLabel="Projects" />

      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-16 pt-28 md:pt-32">
        <section id="overview" className="pb-14 md:pb-16">
          <div className="hero-intro">
            <Breadcrumb
              items={[
                { label: "Home", href: "/" },
                { label: "Projects", href: "/#projects" },
                { label: "ICCCM 2026" },
              ]}
            />
            <p className="mt-5 inline-flex items-center rounded-lg border border-emerald-300/30 bg-emerald-300/[0.08] px-3 py-1.5 font-mono text-xs font-semibold tracking-[0.08em] text-emerald-200">
              Accepted for Presentation · ICCCM 2026
            </p>
            <h1 className="mt-5 max-w-5xl text-3xl font-black leading-tight tracking-[-0.025em] md:text-5xl">
              {paper.title}
            </h1>
            <p className="mt-3 text-lg font-semibold text-emerald-100">{paper.titleZh}</p>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-stretch">
            {/* A dl may only hold dt/dd groups wrapped in one level of div. */}
            <dl className="surface-panel grid content-start gap-4 rounded-2xl p-5 sm:grid-cols-2 md:p-6">
              <div className="border-b border-white/10 pb-4 sm:col-span-2">
                <dt className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Conference
                </dt>
                <dd className="mt-1 text-[15px] font-semibold leading-6 text-slate-100">{paper.conference}</dd>
              </div>
              <div>
                <dt className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Date</dt>
                <dd className="stat-value mt-1 text-[15px] font-semibold leading-6 text-slate-100 tabular-nums">
                  {paper.date}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Location
                </dt>
                <dd className="mt-1 text-[15px] font-semibold leading-6 text-slate-100">{paper.location}</dd>
              </div>
            </dl>

            <StatStrip items={headlineStats} columns={3} className="hero-panel h-full" />
          </div>
        </section>

        <section id="approach" className="section-divider py-14 md:py-16">
          <SectionHeader eyebrow="Problem → Approach" title="不只給分數，也要給回饋" />

          <div data-reveal className="surface-inset mt-6 max-w-4xl border-l-2 border-l-amber-300/60 p-4 md:p-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">Problem</p>
            <p className="mt-1.5 text-[15px] leading-8 text-slate-200 md:text-base">{problem}</p>
          </div>

          <ol data-reveal-group className="mt-8 grid gap-4 md:grid-cols-3">
            {approach.map((step) => (
              <li key={step.title} className="surface-card flex flex-col rounded-2xl p-5 md:p-6">
                <p className="w-fit rounded-md border border-emerald-300/25 bg-emerald-300/[0.07] px-2 py-0.5 font-mono text-xs font-bold text-emerald-200 tabular-nums">
                  STEP {step.index}
                </p>
                <h3 className="mt-3 text-xl font-bold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-300">{step.text}</p>
                <TagList items={step.methods} className="mt-auto pt-5" />
              </li>
            ))}
          </ol>
        </section>

        <section id="results" className="section-divider py-14 md:py-16">
          <SectionHeader
            eyebrow="Results"
            title="三項實驗驗證系統表現"
            description="以 Hugging Face 評語資料集訓練模型，並分別驗證文本分類、評分系統與評語生成品質。"
          />

          <div data-reveal-group className="mt-8 grid gap-5 md:grid-cols-3">
            {experiments.map((experiment) => (
              <article key={experiment.title} className="surface-panel flex flex-col rounded-2xl p-5 md:p-6">
                <div className="flex items-baseline justify-between gap-3 border-b border-white/10 pb-3">
                  <h3 className="text-lg font-bold text-white">{experiment.title}</h3>
                  <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">{experiment.code}</span>
                </div>
                <div className="mt-5 grid gap-4">
                  {experiment.metrics.map((metric) =>
                    metric.kind === "bar" ? (
                      <BarMetric
                        key={metric.label}
                        label={metric.label}
                        valueText={metric.valueText}
                        percent={metric.percent}
                        accent="emerald"
                      />
                    ) : (
                      <div
                        key={metric.label}
                        className="surface-inset flex items-baseline justify-between gap-4 px-4 py-3"
                      >
                        <span className="text-sm font-semibold text-slate-300">{metric.label}</span>
                        <span className="stat-value text-xl font-black text-emerald-300 tabular-nums">
                          {metric.valueText}
                        </span>
                      </div>
                    ),
                  )}
                </div>
              </article>
            ))}
          </div>

          <TagList label="Applications" items={applications} variant="accent" className="mt-7" />
        </section>

        <section id="proof" className="section-divider py-14 md:py-16">
          <SectionHeader eyebrow="Official proof" title="接受通知函" />
          <div data-reveal>
            <ImageLightboxGallery
              items={proofs}
              actionLabel="放大文件"
              gridClassName="mt-8 grid gap-6 md:grid-cols-2"
              imageClassName="h-full w-full rounded-lg object-contain shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition duration-300 group-hover:scale-[1.015]"
              imageSizes="(min-width: 768px) 50vw, 100vw"
              imageWrapperClassName="flex h-[360px] w-full items-center justify-center bg-[#0a1014]/90 p-4 md:h-[460px] md:p-5"
              showTitle
              titleClassName="text-base font-semibold text-white md:text-lg"
              variant="emerald"
            />
          </div>
        </section>

        <SubpageFooter next={["awards", "intentQa"]} />
      </div>
    </main>
  );
}
