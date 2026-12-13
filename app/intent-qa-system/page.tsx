import { accuracy, gain } from "../project-facts";
import Link from "next/link";
import SubpageFrame from "../subpage-frame";
import Arrow from "../arrow-icon";
import BarMetric from "../components/bar-metric";
import Breadcrumb from "../components/breadcrumb";
import PipelineFlow, { type PipelineStep } from "../components/pipeline-flow";
import SectionHeader from "../components/section-header";
import StatStrip, { type StatStripItem } from "../components/stat-strip";
import TagList from "../components/tag-list";
import ImageLightboxGallery from "../image-lightbox-gallery";
import bestPaperCertificate from "./images/2026-11-14-ciie2026-best-paper-award.png";
import { pageMetadata } from "../site-config";

// Sources: Huang_Kai-Chun_Resume.pdf (projects and conference sections) for the method and figures;
// the CIIE 2026 Best Paper certificate (public/file/ciie-2026-best-paper-award.pdf) for the paper's
// official title, authors, award and date. The page only states what those two documents record.

const paper = {
  titleZh: "應用知識蒸餾與使用者意圖識別技術之智慧問答模式系統",
  titleEn:
    "An Intelligent Question-Answering System Based on Knowledge Distillation and User Intent Recognition Technologies",
  authors: ["楊士霆", "黃凱浚", "李昌豫", "李翃逸"],
  me: "黃凱浚",
  conference: "2026 中國工業工程學會年會暨學術研討會",
  coEvent: "114 年度國科會工程處工業工程與管理學門專題研究計畫成果發表會",
  issuer: "中國工業工程學會",
  award: "最佳論文獎",
  date: "2026.11.14",
  certificateHref: "/file/ciie-2026-best-paper-award.pdf",
};

// The award is the last tile and the only highlighted one, as on the LLaMA 3 case study.
const heroStats: StatStripItem[] = [
  { value: `${accuracy.after}%`, label: "意圖分類 Accuracy（蒸餾後）" },
  { value: accuracy.sentences, label: "句 soft label" },
  { value: accuracy.pairs, label: "組 QA 資料" },
  { value: "最佳論文", label: "CIIE 2026 年會", highlight: true },
];

const pipelineSteps: PipelineStep[] = [
  {
    index: "01",
    title: "使用者問題",
    detail: "輸入句子",
  },
  {
    index: "02",
    title: "意圖辨識",
    detail: "蒸餾後的 BiLSTM",
    accent: true,
  },
  {
    index: "03",
    title: "答案生成",
    detail: "微調後的 Gemma 4-E4B",
    accent: true,
  },
  {
    index: "04",
    title: "評估",
    detail: "BLEU · ROUGE · METEOR · BERTScore",
  },
];

const modules = [
  {
    index: "01",
    title: "意圖辨識：知識蒸餾",
    summary: "把大型模型的判斷能力，轉移到能快速推論的輕量模型。",
    steps: [
      "微調 GPT-OSS-20B 作為教師模型",
      `以教師模型為 ${accuracy.sentences} 個句子產生 soft label`,
      "用 soft label 訓練輕量的 BiLSTM 學生模型",
    ],
    methods: ["GPT-OSS-20B", "BiLSTM", "Knowledge Distillation", "PyTorch"],
  },
  {
    index: "02",
    title: "答案生成：微調 Gemma",
    summary: "整理高品質問答資料，微調模型產生回答。",
    steps: [
      `清理並格式化 ${accuracy.pairs} 組 QA 資料`,
      "以 QLoRA 與 Unsloth 微調 Gemma 4-E4B",
    ],
    methods: ["Gemma 4-E4B", "QLoRA", "Unsloth"],
  },
  {
    index: "03",
    title: "評估流程",
    summary: "用同一套流程比較不同設定下的生成答案。",
    steps: ["建立自動化評估流程", "以 BLEU、ROUGE、METEOR 與 BERTScore 比較生成答案"],
    methods: ["BLEU", "ROUGE", "METEOR", "BERTScore"],
  },
];

const techStack = [
  "Python",
  "PyTorch",
  "Unsloth",
  "QLoRA",
  "GPT-OSS-20B",
  "BiLSTM",
  "Gemma 4-E4B",
  "BERTScore",
];

const intentNavItems = [
  { label: "Overview", href: "#overview" },
  { label: "Approach", href: "#approach" },
  { label: "Results", href: "#results" },
  { label: "Award", href: "#award" },
  { label: "Status", href: "#status" },
];

export const metadata = pageMetadata("/intent-qa-system", "知識蒸餾 × 意圖辨識問答系統", `以知識蒸餾將微調後的 GPT-OSS-20B 轉移到輕量 BiLSTM，意圖分類準確率由 ${accuracy.before}% 提升至 ${accuracy.after}%；並以 ${accuracy.pairs} 組 QA 微調 Gemma 4-E4B 生成答案。論文獲 CIIE 2026 最佳論文獎。`);

export default function IntentQaSystemPage() {
  return (
    <SubpageFrame
      items={intentNavItems}
      backHref="/#projects"
      backLabel="Projects"
      next={["llama", "automation"]}
    >
      <section id="overview" className="pb-12 md:pb-16">
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Projects", href: "/#projects" },
            { label: "知識蒸餾 × 意圖辨識問答系統" },
          ]}
        />

        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
            <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.6)]" aria-hidden="true" />
            <span>Case study · NLP research</span>
          </p>
          <a
            href="#award"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-300/[0.08] px-3 py-1 text-sm font-semibold text-amber-200 transition-colors duration-150 hover:border-amber-300/65 hover:bg-amber-300/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            ★ CIIE 2026 {paper.award}
          </a>
          <span className="inline-flex items-center rounded-lg border border-line-default bg-elevated px-3 py-1 font-mono text-sm font-medium text-ink">
            進行中 · 2025.09–
          </span>
        </div>

        <h1 className="heading-gradient mt-4 text-3xl font-semibold leading-[1.16] tracking-tight md:text-5xl lg:text-[3.4rem]">
          知識蒸餾 × 意圖辨識問答系統
        </h1>

        <div className="surface-inset mt-5 max-w-3xl p-4 md:p-5">
          <p className="text-base font-semibold leading-7 text-ink md:text-lg">
            論文｜{paper.titleZh}
          </p>
          <p lang="en" className="mt-1 text-sm leading-6 text-ink-muted">
            {paper.titleEn}
          </p>
        </div>

        <p className="mt-5 max-w-3xl text-base leading-[1.8] text-ink-secondary md:text-lg">
          先辨識使用者問題的意圖，再生成回答。意圖辨識以知識蒸餾把大型模型壓成輕量的 BiLSTM，答案生成則微調 Gemma 4-E4B。
        </p>

        <StatStrip items={heroStats} columns={4} className="mt-8" />
      </section>

      <section id="approach" className="section-divider py-12 md:py-16">
        <SectionHeader eyebrow="01 · Approach" title="兩個模型，各做擅長的事" />

        <PipelineFlow label="QA Pipeline" steps={pipelineSteps} className="mt-8" />

        <div className="mt-4 grid gap-4 lg:grid-cols-3" data-reveal-group>
          {modules.map((module) => (
            <article
              key={module.title}
              className="surface-card flex flex-col p-5 md:p-6"
            >
              <p className="font-mono text-xs font-medium tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
                MODULE {module.index}
              </p>
              <h3 className="mt-2 text-xl font-semibold tracking-tight text-ink">{module.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-secondary">{module.summary}</p>
              <ol className="mt-5 grid gap-3 border-t border-line-subtle pt-4">
                {module.steps.map((step, index) => (
                  <li key={step} className="flex gap-3 text-sm leading-6 text-ink">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[rgb(var(--accent)/0.38)] bg-[rgb(var(--accent)/0.08)] font-mono text-xs font-medium text-emerald-200">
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
        <SectionHeader
          eyebrow="02 · Results"
          title={`蒸餾讓輕量模型的準確率提升 ${gain} 個百分點`}
        />

        <div
          className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]"
          data-reveal-group
        >
          <figure className="surface-panel rounded-2xl p-5 md:p-6">
            <figcaption className="text-lg font-semibold tracking-tight text-ink">意圖分類 Accuracy</figcaption>
            <ul className="mt-5 grid gap-4">
              <li className="surface-inset p-4">
                <BarMetric
                  label="蒸餾前"
                  valueText={`${accuracy.before.toFixed(2)}%`}
                  percent={accuracy.before}
                  accent="muted"
                />
              </li>
              <li className="surface-inset border-[rgb(var(--accent)/0.28)] bg-[rgb(var(--accent)/0.05)] p-4">
                <BarMetric
                  label="蒸餾後"
                  valueText={`${accuracy.after.toFixed(2)}%`}
                  percent={accuracy.after}
                  deltaText={`+${gain} pp`}
                  accent="emerald"
                />
              </li>
            </ul>
            <p className="mt-5 border-l-2 border-[rgb(var(--accent)/0.45)] pl-3.5 text-sm leading-6 text-ink">
              {`以微調後的 GPT-OSS-20B 為 ${accuracy.sentences} 個句子產生 soft label，蒸餾到輕量的 BiLSTM 後，意圖分類準確率由 ${accuracy.before}% 提升至 ${accuracy.after}%。`}
            </p>
          </figure>

          <div className="surface-panel flex flex-col justify-center rounded-2xl p-5 md:p-6">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
              Accuracy gain
            </p>
            <p className="stat-value heading-gradient mt-2 text-5xl font-semibold tracking-tight">+{gain}</p>
            <p className="mt-2 text-sm leading-6 text-ink-secondary">{`個百分點（${accuracy.before}% → ${accuracy.after}%）`}</p>
          </div>
        </div>
      </section>

      <section id="award" className="section-divider py-12 md:py-16">
        <SectionHeader eyebrow="03 · Award" title="CIIE 2026 最佳論文獎" />

        <div
          className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-8"
          data-reveal-group
        >
          <ImageLightboxGallery
            items={[
              {
                title: "最佳論文獎狀",
                image: bestPaperCertificate,
                alt: `${paper.conference}最佳論文獎狀：${paper.titleZh}`,
                originalHref: paper.certificateHref,
              },
            ]}
            actionLabel="放大查看"
            gridClassName="grid"
            imageClassName="h-auto max-h-full w-auto max-w-full rounded-lg bg-white object-contain shadow-[var(--shadow-card)] transition duration-200 ease-out group-hover:scale-[1.02]"
            imageSizes="(min-width: 1024px) 40vw, 100vw"
            imageWrapperClassName="flex h-[320px] items-center justify-center border-b border-line-subtle bg-cell p-4 md:h-[400px]"
            showTitle
            titleClassName="text-sm font-semibold text-ink"
            variant="amber"
          />

          <div className="surface-panel min-w-0 rounded-2xl p-5 md:p-6">
            <div className="flex items-center gap-4">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-300 text-sm font-bold text-ink-inverse"
                aria-hidden="true"
              >
                ★
              </span>
              <div className="min-w-0">
                <p className="text-lg font-semibold tracking-tight text-amber-300">{paper.award}</p>
                <h3 className="text-lg font-semibold leading-7 tracking-tight text-ink md:text-xl">
                  {paper.conference}
                </h3>
              </div>
            </div>

            {/* Each dt/dd pair sits in one direct child of the dl, which is all a dl may contain. */}
            <dl className="mt-6 grid gap-5 border-t border-line-subtle pt-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="font-mono text-sm font-medium uppercase tracking-[0.16em] text-ink-muted">
                  論文題目
                </dt>
                <dd className="mt-1 text-base font-semibold leading-7 text-ink">
                  {paper.titleZh}
                </dd>
                <dd lang="en" className="mt-1 text-sm leading-6 text-ink-muted">
                  {paper.titleEn}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-mono text-sm font-medium uppercase tracking-[0.16em] text-ink-muted">
                  作者
                </dt>
                <dd className="mt-1 text-base leading-7 text-ink-secondary">
                  {paper.authors.map((author, index) => (
                    <span key={author}>
                      {index > 0 ? "、" : ""}
                      <span className={author === paper.me ? "font-semibold text-ink" : undefined}>
                        {author}
                      </span>
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-sm font-medium uppercase tracking-[0.16em] text-ink-muted">
                  頒發單位
                </dt>
                <dd className="mt-1 text-base leading-7 text-ink-secondary">{paper.issuer}</dd>
              </div>
              <div>
                <dt className="font-mono text-sm font-medium uppercase tracking-[0.16em] text-ink-muted">
                  頒發日期
                </dt>
                <dd className="stat-value mt-1 font-mono text-base font-medium leading-7 text-ink-secondary">
                  {paper.date}
                </dd>
              </div>
            </dl>

            <p className="mt-6 max-w-[42em] border-l-2 border-amber-300/50 pl-3.5 text-sm leading-7 text-ink-secondary">
              研討會與{paper.coEvent}合併舉行，本論文經大會評選為最佳論文。
            </p>
            <a
              href={paper.certificateHref}
              target="_blank"
              rel="noopener noreferrer"
              className="link-arrow mt-5"
            >
              開啟獎狀 PDF <Arrow kind="external" />
            </a>
          </div>
        </div>
      </section>

      <section id="status" className="section-divider py-12 md:py-16">
        <SectionHeader eyebrow="04 · Status" title="目前進度" />

        <div className="surface-panel mt-6 rounded-2xl p-5 md:p-6" data-reveal>
          <div className="max-w-[42em] border-l-2 border-[rgb(var(--accent)/0.5)] pl-4">
            <p className="font-semibold text-ink">持續進行中</p>
            <p className="mt-2 text-[15px] leading-[1.75] text-ink-secondary">
              專案自 2025.09 開始、仍在進行中。目前已完成意圖辨識的蒸餾、Gemma 4-E4B 的微調，以及比較生成答案的評估流程；論文已於 CIIE 2026 經大會評選為最佳論文。
            </p>
          </div>
        </div>

        <TagList label="Tech stack" items={techStack} className="mt-8" />

        <Link href="/#projects" className="link-arrow mt-8">
          看其他專案與論文 <Arrow />
        </Link>
      </section>
    </SubpageFrame>
  );
}
