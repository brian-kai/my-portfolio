import { essay } from "../project-facts";
import BarMetric from "../components/bar-metric";
import SubpageFrame from "../subpage-frame";
import Breadcrumb from "../components/breadcrumb";
import SectionHeader from "../components/section-header";
import StatStrip, { type StatStripItem } from "../components/stat-strip";
import TagList from "../components/tag-list";
import ImageLightboxGallery from "../image-lightbox-gallery";

import proofPage1 from "../image/icccm-2026-acceptance-notification-page-1.png";
import proofPage2 from "../image/icccm-2026-acceptance-notification-page-2.png";
import { pageMetadata } from "../site-config";

const paper = {
  title: "An Objective Essay Scoring and Commentary Generation System with LSTM Model",
  titleZh: "以 LSTM 模型之文章客觀評分與評語生成模式",
  conference: "The 14th International Conference on Computer and Communications Management (ICCCM 2026)",
  date: "July 24–26, 2026",
  location: "Tokyo, Japan",
};

const headlineStats: StatStripItem[] = [
  { value: essay.f1, label: "文本分類 F1" },
  { value: essay.scc, label: "評分系統 SCC" },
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
      { kind: "bar", label: "F1", valueText: essay.f1, percent: Number(essay.f1) * 100 },
    ],
  },
  {
    code: "EXP 02",
    title: "評分系統",
    metrics: [
      { kind: "bar", label: "PCC（皮爾森相關）", valueText: essay.pcc, percent: Number(essay.pcc) * 100 },
      { kind: "bar", label: "SCC（斯皮爾曼相關）", valueText: essay.scc, percent: Number(essay.scc) * 100 },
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

export const metadata = pageMetadata("/icccm", "ICCCM 2026 · LSTM Essay Scoring", `Accepted for presentation at ICCCM 2026 (Tokyo): an LSTM-based objective essay scoring and commentary generation system — F1 ${essay.f1}, SCC ${essay.scc}, 66.7% commentary consistency.`);

export default function IcccmPage() {
  return (
    <SubpageFrame
      items={icccmNavItems}
      backHref="/#projects"
      backLabel="Projects"
      next={["awards", "intentQa"]}
    >
      <section id="overview" className="pb-14 md:pb-16">
        <div className="hero-intro">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Projects", href: "/#projects" },
              { label: "ICCCM 2026" },
            ]}
          />
          <p className="mt-5 inline-flex items-center rounded-lg border border-[rgb(var(--accent)/0.3)] bg-[rgb(var(--accent)/0.08)] px-3 py-1.5 font-mono text-xs font-medium tracking-[0.16em] text-emerald-200">
            Accepted for Presentation · ICCCM 2026
          </p>
          <h1 className="heading-gradient mt-5 max-w-5xl text-3xl font-semibold leading-[1.14] tracking-tight md:text-5xl">
            {paper.title}
          </h1>
          <p className="mt-3 text-lg font-medium text-ink-secondary">{paper.titleZh}</p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-stretch">
          {/* A dl may only hold dt/dd groups wrapped in one level of div. */}
          <dl className="surface-panel grid content-start gap-4 rounded-2xl p-5 sm:grid-cols-2 md:p-6">
            <div className="border-b border-line-subtle pb-4 sm:col-span-2">
              <dt className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                Conference
              </dt>
              <dd className="mt-1 text-[15px] font-semibold leading-6 text-ink">{paper.conference}</dd>
            </div>
            <div>
              <dt className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">Date</dt>
              <dd className="stat-value mt-1 text-[15px] font-semibold leading-6 text-ink tabular-nums">
                {paper.date}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                Location
              </dt>
              <dd className="mt-1 text-[15px] font-semibold leading-6 text-ink">{paper.location}</dd>
            </div>
          </dl>

          <StatStrip items={headlineStats} columns={3} className="hero-panel h-full" />
        </div>
      </section>

      <section id="approach" className="section-divider py-14 md:py-16">
        <SectionHeader eyebrow="Problem → Approach" title="不只給分數，也要給回饋" />

        <div data-reveal className="surface-inset mt-6 max-w-4xl border-l-2 border-l-line-strong p-4 md:p-5">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">Problem</p>
          <p className="mt-1.5 text-[15px] leading-[1.75] text-ink md:text-base md:leading-[1.8]">{problem}</p>
        </div>

        <ol data-reveal-group className="mt-8 grid gap-4 md:grid-cols-3">
          {approach.map((step) => (
            <li key={step.title} className="surface-card flex flex-col p-5 md:p-6">
              <p className="w-fit rounded-md border border-[rgb(var(--accent)/0.28)] bg-[rgb(var(--accent)/0.08)] px-2 py-0.5 font-mono text-xs font-medium tracking-[0.16em] text-emerald-200 tabular-nums">
                STEP {step.index}
              </p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-7 text-ink-secondary">{step.text}</p>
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
              <div className="flex items-baseline justify-between gap-3 border-b border-line-subtle pb-3">
                <h3 className="text-lg font-semibold tracking-tight text-ink">{experiment.title}</h3>
                <span className="font-mono text-xs font-medium tracking-[0.16em] text-ink-muted tabular-nums">
                  {experiment.code}
                </span>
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
                      <span className="text-sm font-medium text-ink-secondary">{metric.label}</span>
                      <span className="stat-value text-xl font-semibold tracking-tight text-[rgb(var(--accent))] tabular-nums">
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
            imageClassName="h-full w-full rounded-lg object-contain shadow-[var(--shadow-card)] transition duration-200 ease-out group-hover:scale-[1.015]"
            imageSizes="(min-width: 768px) 50vw, 100vw"
            imageWrapperClassName="flex h-[360px] w-full items-center justify-center bg-cell p-4 md:h-[460px] md:p-5"
            showTitle
            titleClassName="text-base font-semibold tracking-tight text-ink md:text-lg"
            variant="emerald"
          />
        </div>
      </section>
    </SubpageFrame>
  );
}
