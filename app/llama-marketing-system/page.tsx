import Link from "next/link";
import Arrow from "../arrow-icon";
import { projectLeadership } from "../academic-experiences";
import BarMetric from "../components/bar-metric";
import Breadcrumb from "../components/breadcrumb";
import PageBackdrop from "../components/page-backdrop";
import SectionHeader from "../components/section-header";
import StatStrip, { type StatStripItem } from "../components/stat-strip";
import TagList from "../components/tag-list";
import LightboxImage from "../lightbox-image";
import { llamaAwards, medalTones } from "../llama-awards";
import PageReveal from "../page-reveal";
import SubpageFooter from "../subpage-footer";
import SubpageNav from "../subpage-nav";
import ExperimentTabs, {
  type HumanExperiment,
  type MetricExperiment,
} from "./experiment-tabs";
import systemDiagram from "./images/llama-system-diagram.svg";
import { pageMetadata } from "../site-config";

// Sources: 2025-12 graduation thesis 「基於 LLaMA 3 模型結合消費者偏好生成個人化產品行銷文案模式」;
// the baseline comparison is the CIIE 2025 paper version, as printed on the research poster (public/file).

const heroStats: StatStripItem[] = [
  { value: "78,113", label: "筆訓練資料" },
  { value: "23.62", label: "METEOR（基準 14.44）" },
  { value: "0.89", label: "人工評估流暢性" },
  { value: "5", label: "項獎項", highlight: true },
];

const problems = [
  {
    index: "01",
    title: "沒有反映實際需求",
    text: "傳統行銷文案多針對目標族群撰寫，未能反映消費者的實際需求，難以精準觸及每位消費者的關注點。",
  },
  {
    index: "02",
    title: "模板化、難以因應情境",
    text: "固定模板與通用語句限制了文案依情境調整的能力，無法滿足產品比較或特定使用場景等多樣需求。",
  },
  {
    index: "03",
    title: "忽略情感特徵",
    text: "現有生成技術多聚焦語意一致性與主題相關性，較少整合情感分析，使文案難以引起情感共鳴。",
  },
];

const goals: [string, string][] = [
  ["消費者偏好解析", "解析消費者評論中的需求與偏好，作為個人化文案的基礎。"],
  ["語意與情感特徵整合", "以 SBERT 擷取並整合語意與情感特徵，兼顧邏輯一致與情感共鳴。"],
  ["個人化行銷文案生成", "依偏好解析結果，透過 LLaMA 3 生成對應的個人化文案。"],
];

const modules = [
  {
    index: "01",
    title: "產品消費者偏好分析",
    summary: "蒐集產品描述與消費者評論，擷取關鍵字、分析主題，並依情感偏好進行分群。",
    steps: [
      "蒐集 Amazon 產品描述與評論資料並進行文本預處理",
      "以 TextRank 擷取產品描述與評論中的核心關鍵字",
      "以 LDA 進行主題分析",
      "結合語意、情感與產品描述向量，以 K-Means 進行消費者偏好分群",
    ],
    methods: ["TextRank", "LDA", "K-Means", "PCA", "Sentiment Vector"],
  },
  {
    index: "02",
    title: "行銷文案語意偏好分析",
    summary: "以 SBERT 將行銷文案與評論轉為語意向量，透過密度分群找出文案的語意與語氣偏好。",
    steps: [
      "以 SBERT 產生行銷文案與評論的語意向量",
      "以 UMAP 降維並以 HDBSCAN 進行語意分群",
      "標註各文案群集的主題與語氣偏好",
      "以 GPT-4o 依語氣、族群與主題進行資料增強（78,485 筆）",
    ],
    methods: ["SBERT", "UMAP", "HDBSCAN", "GPT-4o API", "Prompt Design"],
  },
  {
    index: "03",
    title: "個人化產品行銷文案生成",
    summary: "合併產品描述、評論偏好與增強文案，以 QLoRA 微調 LLaMA 3 8B 生成個人化文案。",
    steps: [
      "將產品描述與評論以問答形式合併，轉為模型輸入格式",
      "以 Unsloth 提供之 LLaMA 3 8B 為預訓練模型",
      "以 QLoRA（4-bit 量化與雙重量化）微調，降低記憶體與運算成本",
      "以 62,490 筆訓練、15,622 筆測試資料訓練並評估生成結果",
    ],
    methods: ["LLaMA 3 8B", "QLoRA", "Unsloth", "PyTorch"],
  },
];

// Headline generation result: the same figures the homepage and resume quote.
const baseline = [
  { metric: "BLEU-3", ours: 18.92, base: 14.95 },
  { metric: "BLEU-4", ours: 14.44, base: 11.41 },
  { metric: "METEOR", ours: 23.62, base: 14.44 },
];
const baselineScale = 25;

const experiments: {
  generation: MetricExperiment;
  clustering: MetricExperiment;
  human: HumanExperiment;
} = {
  generation: {
    title: "實驗一：與其他生成模型比較",
    setup: "以 eC-Tab2Text 公開資料集（1,052 筆）生成行銷文案，與 Guanilo 等人（2025）之模型比較。",
    metrics: [
      ["15.11", "BLEU-2"],
      ["29.25", "ROUGE-1"],
      ["22.34", "ROUGE-L"],
      ["16.16", "METEOR"],
    ],
    finding: "BLEU-2 與 METEOR 皆優於比較模型、ROUGE-1 略低，顯示生成內容在語意覆蓋與關鍵語彙對齊上表現較佳。",
  },
  clustering: {
    title: "實驗二：語意分群效能",
    setup: "比較 FastText、Word2Vec、BERT 與 SBERT 四種詞嵌入搭配 UMAP + HDBSCAN 的分群品質。",
    metrics: [
      ["0.5038", "輪廓係數（越高越好）"],
      ["20,526.57", "CH 指數（越高越好）"],
      ["0.5353", "DB 指數（越低越好）"],
      ["3 分 49 秒", "訓練時間（BERT 需 7 分 29 秒）"],
    ],
    finding: "SBERT 組合在各項指標皆優於其他詞嵌入，且訓練時間約為 BERT 的一半。",
  },
  human: {
    title: "實驗三：人工評估生成品質",
    setup: "隨機選取 16 組產品資訊與評論生成文案，以問卷評估，並以 Kappa 係數篩選有效受測者。",
    scores: [
      ["流暢性", 0.89],
      ["多樣性", 0.87],
      ["吸引力", 0.85],
      ["相關性", 0.8],
    ],
    finding: "四項指標皆達 0.80 以上，生成文案在使用者主觀感受與語意呈現上表現良好。",
  },
};

const techStack = [
  "LLaMA 3 8B",
  "QLoRA",
  "Unsloth",
  "PyTorch",
  "GPT-4o API",
  "SBERT",
  "UMAP",
  "HDBSCAN",
  "TextRank",
  "LDA",
  "K-Means",
  "JSP",
  "SQL Server",
];

const llamaNavItems = [
  { label: "Overview", href: "#overview" },
  { label: "Problem", href: "#problem" },
  { label: "Approach", href: "#approach" },
  { label: "Results", href: "#results" },
  { label: "Role", href: "#role" },
  { label: "Awards", href: "#awards" },
];

export const metadata = pageMetadata("/llama-marketing-system", "LLaMA 3 個人化產品行銷文案生成系統", "結合消費者偏好分析、語意分群與 QLoRA 微調 LLaMA 3 的個人化行銷文案生成研究，獲 CIIE 2025 最佳論文等 5 項獎項。");

export default function LlamaMarketingSystemPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#070b0e] text-white [overflow-wrap:anywhere]">
      <PageBackdrop theme="emerald" />
      <PageReveal />
      <SubpageNav items={llamaNavItems} backHref="/#projects" backLabel="Projects" />

      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-16 pt-28 md:pt-32">
        <section id="overview" className="pb-12 md:pb-16">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Projects", href: "/#projects" },
              { label: "LLaMA 3 行銷文案系統" },
            ]}
          />

          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="inline-flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
              <span className="h-px w-4 shrink-0 bg-emerald-300/60" aria-hidden="true" />
              <span>Case study · Graduation research</span>
            </p>
            <Link
              href="#awards"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/40 bg-amber-300/[0.08] px-3 py-1 text-sm font-bold text-amber-100 transition hover:border-amber-300/70 hover:bg-amber-300/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            >
              ★ CIIE 2025 最佳論文 · 5 項獎項
            </Link>
          </div>

          <h1 className="mt-4 text-3xl font-black leading-tight md:text-5xl lg:text-[3.4rem]">
            LLaMA 3 個人化產品行銷文案生成系統
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-300 md:text-lg">
            解析消費者評論中的偏好，結合語意與情感特徵，以 QLoRA 微調 LLaMA 3 8B，為不同消費者生成更貼近需求的產品行銷文案。
          </p>

          <StatStrip items={heroStats} columns={4} className="mt-8" />

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a
              href="/file/graduation-project-poster.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary rounded-xl"
            >
              研究海報 <Arrow kind="external" />
            </a>
            <Link href="/conference" className="btn btn-secondary rounded-xl">
              研討會發表與獲獎證明 <Arrow />
            </Link>
          </div>
        </section>

        <section id="problem" className="section-divider py-12 md:py-16">
          <SectionHeader eyebrow="01 · Problem" title="傳統行銷文案的三個痛點" />

          <div className="mt-8 grid gap-4 md:grid-cols-3" data-reveal-group>
            {problems.map((problem) => (
              <article key={problem.title} className="surface-card rounded-2xl p-5 md:p-6">
                <p className="font-mono text-xs font-bold tracking-[0.14em] text-emerald-300">
                  {problem.index}
                </p>
                <h3 className="mt-2 text-lg font-bold text-white">{problem.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-slate-300">{problem.text}</p>
              </article>
            ))}
          </div>

          <div
            data-reveal
            className="surface-panel mt-5 grid gap-5 rounded-2xl border-amber-300/25 bg-[linear-gradient(120deg,rgba(252,211,77,0.08),transparent_60%)] p-5 md:p-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-center"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-7">
              <p className="stat-value shrink-0 text-4xl font-black text-amber-300 md:text-5xl">
                約 30%
              </p>
              <p className="text-[15px] leading-7 text-slate-200">
                的消費者會因文案中的產品資訊不足、或與自身需求相關性低，而降低購買意圖。
                <span className="mt-1 block text-sm text-slate-400">
                  資料來源：Amsl 等人（2023），引自論文第一章
                </span>
              </p>
            </div>
            <div className="surface-inset p-4">
              <BarMetric
                label="購買意圖受影響比例"
                valueText="約 30%"
                percent={30}
                accent="amber"
                secondaryText="因資訊不足或需求相關性低"
              />
            </div>
          </div>

          <h3 className="mt-10 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            Research goals
          </h3>
          <ol className="mt-4 grid gap-4 md:grid-cols-3" data-reveal-group>
            {goals.map(([title, text], index) => (
              <li key={title} className="surface-card rounded-2xl p-5">
                <span className="inline-flex h-6 items-center rounded-md border border-emerald-300/35 bg-emerald-300/[0.08] px-2 font-mono text-xs font-bold text-emerald-200">
                  0{index + 1}
                </span>
                <p className="mt-3 font-bold text-white">{title}</p>
                <p className="mt-1.5 text-sm leading-6 text-slate-300">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="approach" className="section-divider py-12 md:py-16">
          <SectionHeader eyebrow="02 · Approach" title="系統架構：三個模組串成一條生成流程" />

          <figure className="mt-8" data-reveal>
            <div className="surface-panel rounded-2xl p-2 md:p-3">
              <LightboxImage
                src={systemDiagram}
                alt="LLaMA 3 個人化產品行銷文案生成系統架構圖"
                sizes="(min-width: 1152px) 1104px, 100vw"
                surface="paper"
                roundedClassName="rounded-xl"
                className="h-auto w-full"
              />
            </div>
            <figcaption className="mt-3 text-sm text-slate-400">
              點圖可放大。資料 → 兩個偏好分析模組 → LLaMA 3 生成 → 評估。
            </figcaption>
          </figure>

          <div className="mt-8 grid gap-4 lg:grid-cols-3" data-reveal-group>
            {modules.map((module) => (
              <article
                key={module.title}
                className="surface-card flex flex-col rounded-2xl p-5 md:p-6"
              >
                <p className="font-mono text-xs font-bold tracking-[0.14em] text-emerald-300">
                  MODULE {module.index}
                </p>
                <h3 className="mt-2 text-xl font-bold text-white">{module.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{module.summary}</p>
                <ol className="mt-5 grid gap-3 border-t border-white/10 pt-4">
                  {module.steps.map((step, index) => (
                    <li key={step} className="flex gap-3 text-sm leading-6 text-slate-200">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-300/40 bg-emerald-300/[0.08] font-mono text-xs font-bold text-emerald-200">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <TagList items={module.methods} className="mt-auto pt-5" />
              </article>
            ))}
          </div>
        </section>

        <section id="results" className="section-divider py-12 md:py-16">
          <SectionHeader eyebrow="03 · Results" title="生成品質優於已發表基準，並以三個實驗驗證" />

          <div
            data-reveal
            className="surface-panel mt-8 rounded-2xl border-emerald-300/25 bg-[linear-gradient(120deg,rgba(110,231,183,0.06),transparent_60%)] p-5 md:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h3 className="text-lg font-bold text-white">生成品質：與已發表的基準比較</h3>
              <p className="text-sm leading-6 text-slate-400">
                CIIE 2025 研討會論文版 · 基準為 Guo 等人（2022）
              </p>
            </div>
            <ul className="mt-5 grid gap-4 md:grid-cols-3">
              {baseline.map((item) => (
                <li key={item.metric} className="surface-inset rounded-xl p-4">
                  <BarMetric
                    label={item.metric}
                    valueText={item.ours.toFixed(2)}
                    percent={(item.ours / baselineScale) * 100}
                    secondaryPercent={(item.base / baselineScale) * 100}
                    secondaryText={`基準 ${item.base.toFixed(2)}`}
                    deltaText={`+${Math.round((item.ours / item.base - 1) * 100)}%`}
                    accent="emerald"
                  />
                </li>
              ))}
            </ul>
            <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-400">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-4 rounded-full bg-emerald-300" aria-hidden="true" />
                本研究（CIIE 2025）
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-4 rounded-full bg-slate-500" aria-hidden="true" />
                基準：Guo 等人（2022）
              </span>
            </p>
          </div>

          <h3 className="mt-10 font-mono text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">
            論文終版（2025.12）的三個實驗
          </h3>
          <ExperimentTabs
            generation={experiments.generation}
            clustering={experiments.clustering}
            human={experiments.human}
          />
        </section>

        <section id="role" className="section-divider py-12 md:py-16">
          <SectionHeader eyebrow="04 · My role" title={projectLeadership.title} />

          <div className="mt-8 grid gap-4 md:grid-cols-2" data-reveal-group>
            <article className="surface-card rounded-2xl p-5 md:p-6">
              <div className="border-l-2 border-emerald-300/60 pl-4">
                <h3 className="font-bold text-white">研究規劃與團隊協作</h3>
                <p className="mt-2 text-[15px] leading-7 text-slate-300">
                  {projectLeadership.description}
                </p>
              </div>
            </article>
            <article className="surface-card rounded-2xl p-5 md:p-6">
              <div className="border-l-2 border-amber-300/60 pl-4">
                <h3 className="font-bold text-white">模型訓練卡關時</h3>
                <p className="mt-2 text-[15px] leading-7 text-slate-300">
                  {projectLeadership.training}
                </p>
              </div>
            </article>
          </div>

          <TagList label="Tech stack" items={techStack} className="mt-8" />
        </section>

        <section id="awards" className="section-divider py-12 md:py-16">
          <SectionHeader eyebrow="05 · Awards" title="同一份研究，獲得 5 項肯定" />

          <ol className="surface-panel mt-8 overflow-hidden rounded-2xl" data-reveal>
            {llamaAwards.map((award) => {
              const tone = medalTones[award.tone];
              return (
                <li
                  key={award.name}
                  className={`grid gap-2 border-b border-white/10 p-4 transition-colors last:border-b-0 hover:bg-white/[0.03] sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-center sm:gap-5 sm:px-6 ${tone.row}`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black ${tone.medal}`}
                      aria-hidden="true"
                    >
                      {award.medal}
                    </span>
                    <span className={`text-base font-black ${tone.rank}`}>{award.rank}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold leading-6 text-white">{award.name}</p>
                    <p className="text-sm leading-6 text-slate-400">{award.category}</p>
                  </div>
                  <p className="stat-value font-mono text-sm font-semibold text-slate-400 sm:text-right">
                    {award.level}
                    <span className="ml-2 text-slate-300 sm:ml-0 sm:mt-1 sm:block">{award.year}</span>
                  </p>
                </li>
              );
            })}
          </ol>

          <Link href="/conference" className="link-arrow mt-5">
            查看研討會發表與獲獎證明 <Arrow />
          </Link>
        </section>

        <SubpageFooter next={["awards", "automation"]} />
      </div>
    </main>
  );
}
