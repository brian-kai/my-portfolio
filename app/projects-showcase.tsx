import { automation, minutes, accuracy, gain, generation, relativeGain, human, essay } from "./project-facts";
import { seoDemoUrl } from "./site-config";
import Link from "next/link";
import Arrow from "./arrow-icon";
import { joined } from "./components/line-breaks";
import { llamaAwards, medalTones } from "./llama-awards";
import { workflowInternship } from "./resume-highlights";

import SectionHeader from "./components/section-header";
import TagList from "./components/tag-list";
import { words } from "./components/words";
import WorkflowPreview, { ZoomHint, type WorkflowStage } from "./components/workflow-preview";
import LightboxImage from "./lightbox-image";
import MoreProjects, { type MoreProject, type MoreProjectPaper } from "./more-projects";

import llamaSystemDiagram from "./llama-marketing-system/images/llama-system-diagram.svg";
import workflowOverview from "./marketing-automation/images/hreasy-n8n-workflow-overview.webp";

const llamaShowcase = {
  eyebrow: "Case Study · Research",
  award: "CIIE 2025 最佳論文獎",
  title: "LLaMA 3 個人化行銷文案系統",
  role: "專題組長｜規劃研究進度與組員分工，每週彙整兩次進度報告。",
  paper: {
    venue: "CIIE 2025 · 口頭發表",
    title: "基於 LLaMA 3 模型結合消費者偏好生成個人化產品行銷文案模式",
  },
  steps: [
    ["Problem", "制式化的產品描述，難以貼近不同消費者的偏好。"],
    ["Method", "以 QLoRA 於 78K 筆行銷文本微調 LLaMA 3 8B，結合 TextRank、情感分析與分群建立偏好特徵。"],
    ["Outcome", `BLEU-4 ${generation.bleu4.ours}、METEOR ${generation.meteor.ours}，分別比已發表的基準高 ${relativeGain(generation.bleu4)} 與 ${relativeGain(generation.meteor)}；人工評估流暢性 ${human.fluency.toFixed(2)}、相關性 ${human.relevance.toFixed(2)}。`],
  ],
  tags: ["LLaMA 3", "QLoRA", "TextRank", "K-Means", "HDBSCAN"],
  primary: { label: "看案例研究", href: "/llama-marketing-system" },
  secondary: { label: "研究海報", href: "/file/graduation-project-poster.pdf" },
};

// The case study's five stages (app/marketing-automation/page.tsx) folded into four, one fact each
// (" · " joins two facts and is where a detail wraps).
const automationFlow: WorkflowStage[] = [
  { title: "輸入", detail: "派工與素材" },
  { title: "AI 生成", detail: "五路 AI 內容生成" },
  { title: "審核", detail: "AI 品質檢查 · 人工核准" },
  { title: "發布與追蹤", detail: `${automation.platforms} 平台發布 · GA4 成效回饋` },
];

const automationShowcase = {
  eyebrow: "Automation",
  company: "ZOUSTEC",
  role: `${workflowInternship.title} · ${workflowInternship.period}`,
  title: "AI 行銷內容自動化",
  steps: [
    ["Problem", "人工製作與發布內容耗時，且影像模型產出的輪播圖常有文字與版面錯誤。"],
    ["Method", "n8n 自動化流程、GA4 漏斗分析、Fisher 精確檢定與 Benjamini–Hochberg 校正、HTML 輪播圖模板。"],
    ["Outcome", `串接 AI 生成、AI 審核與 ${automation.platforms} 個發布平台，發布 ${automation.posts} 篇，並以 GA4 數據回饋持續改善。`],
  ],
  metrics: [
    [minutes, "分鐘 / 篇"],
    [`${automation.success}%`, "執行成功率"],
    [String(automation.workflows), "n8n 工作流程"],
    [automation.views, "Threads 30 天瀏覽"],
  ],
  tags: ["n8n", "GA4", "Statistical Testing", "Workflow Automation"],
  primary: { label: "看案例研究", href: workflowInternship.href },
};

// Research projects carry their paper here, so the papers need no section of their own.
const moreProjects: MoreProject[] = [
  {
    eyebrow: "NLP · Research",
    award: "CIIE 2026 最佳論文獎",
    featured: true,
    title: "知識蒸餾 × 意圖辨識問答系統",
    summary: `以 ${accuracy.sentences} 句的 soft label 將微調後的 GPT-OSS-20B 蒸餾為輕量 BiLSTM 進行意圖分類，並以 ${accuracy.pairs} 組 QA 微調 Gemma 4-E4B。`,
    stat: { value: `${accuracy.after}%`, label: `意圖分類 Accuracy（蒸餾前 ${accuracy.before}%）` },
    comparison: {
      label: "意圖分類準確率",
      valueText: `${accuracy.after}%`,
      percent: accuracy.after,
      secondaryPercent: accuracy.before,
      secondaryText: `蒸餾前基準 ${accuracy.before}%`,
      deltaText: `+${gain} pp`,
    },
    paper: { venue: "CIIE 2026", title: "應用知識蒸餾與使用者意圖識別技術之智慧問答模式系統" },
    link: { label: "看案例研究", href: "/intent-qa-system" },
  },
  {
    eyebrow: "NLP · Research",
    title: "LSTM 作文評分與評語生成",
    summary: "以分類模型與 TF-IDF 特徵為英文作文客觀評分，並結合 ELMo、Bi-LSTM 與 LSTM 生成評語。",
    highlight: `F1 ${essay.f1} · SCC ${essay.scc} · PCC ${essay.pcc}`,
    paper: {
      venue: "ICCCM 2026 · 東京 · 獲接受發表",
      title: "An Objective Essay Scoring and Commentary Generation System with LSTM Model",
    },
    link: { label: "看研究細節", href: "/icccm" },
  },
  {
    eyebrow: "Live Demo",
    title: "4G SEO Entity Analysis Tool",
    summary: "串接 SERP API 擷取實體並比較關鍵詞，輸出結構化洞察到 Google Sheets。",
    // Stack as in app/skill-work-data.ts (SERP API, Google Sheets, Node.js, Vercel).
    scope: {
      label: "產出",
      title: "線上 Demo · Google Sheets",
      detail: "以 Node.js 開發、部署於 Vercel 的網頁工具，實體分析的資料取自 SERP API 回傳的搜尋結果",
    },
    highlight: "SERP API → Google Sheets",
    link: { label: "開啟線上 Demo", href: seoDemoUrl },
  },
  {
    eyebrow: "Data Analysis · Poster",
    title: "用電趨勢分析",
    summary: "整理 2020–2023 年每日用電資料，以 Python 進行趨勢分析、異常檢測與模型訓練。",
    // From the poster: daily kWh of sites A, C, E, G and I; a next-day forecast per site, more accurate
    // for A and C; anomalies located with box plots and Z-scores. LSTM as in app/(home)/page.tsx and app/honor-student.
    scope: {
      label: "範圍",
      title: "5 個廠域 · 每日用電（kWh）",
      detail: "LSTM 依各廠域歷史用電預測次日用電，A、C 廠域準確度較高；異常點以箱型圖與 Z 分數定位",
    },
    highlight: "Python · Visualization",
    link: { label: "看海報", href: "/file/electricity-usage-trend-analysis-poster.pdf" },
  },
];

const projectButtonClass = "btn btn-secondary w-full sm:w-auto";

/** Problem / Method / Outcome: stacked, and three across from xl, where the column is wide enough. */
function ProjectSteps({ steps, className = "mt-5" }: { steps: string[][]; className?: string }) {
  return (
    <dl className={`grid gap-3 xl:grid-cols-3 xl:gap-6 ${className}`}>
      {steps.map(([label, value]) => (
        <div key={label} className="border-l-2 border-[rgb(var(--accent)/0.38)] pl-4">
          <dt className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
            {label}
          </dt>
          <dd className="mt-1 text-[15px] leading-7 text-ink">{words(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The paper a project produced: venue and status first, then the paper's own title. */
function PaperLine({ paper, className = "" }: { paper: MoreProjectPaper; className?: string }) {
  return (
    <p className={`max-w-[42em] border-l-2 border-line-default pl-3 text-sm leading-6 text-ink-secondary ${className}`}>
      <span className="font-semibold text-ink">論文｜{paper.venue}</span>
      <span className="block">{words(paper.title)}</span>
    </p>
  );
}

/** Everything inside the homepage's #projects section; the section itself (anchor, spacing) stays in app/(home)/page.tsx. */
export default function ProjectsShowcase() {
  return (
    <>
      <SectionHeader
        eyebrow="Selected work"
        title="Projects"
        description="主力專案以系統架構與量化成果呈現完整脈絡，其他研究與作品整理在下方，論文資訊直接寫在各專案上。"
      />

      <div className="mt-8 grid gap-6">
        {/* One column at every width: diagram, text, awards, links. Beside the homepage's sidebar the
            card is too narrow for two columns, which would shrink the diagram past reading; from xl
            only Problem / Method / Outcome sit three across. */}
        <article
          data-reveal
          data-spotlight
          className="surface-panel grid items-start gap-5 rounded-2xl p-5 sm:p-6 md:px-8 md:py-7"
        >
          <figure className="mb-1 min-w-0">
            <div className="overflow-hidden rounded-xl border border-line-subtle bg-cell shadow-[var(--shadow-card)]">
              <LightboxImage
                src={llamaSystemDiagram}
                alt="LLaMA 3 個人化產品行銷文案生成系統架構圖"
                sizes="(min-width: 1280px) 860px, (min-width: 1024px) 700px, 100vw"
                surface="dark"
                roundedClassName="rounded-xl"
                className="h-auto w-full"
              />
            </div>
            <figcaption className="mt-3 text-sm text-ink-muted">
              {words("系統架構：資料 → 偏好分析 → LLaMA 3 → 評估（點圖可放大）")}
            </figcaption>
          </figure>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                {llamaShowcase.eyebrow}
              </span>
              <span className="inline-flex items-center rounded-md border border-amber-300/35 bg-amber-300/10 px-2.5 py-0.5 text-sm font-semibold text-amber-200">
                ★ {llamaShowcase.award}
              </span>
            </div>
            <h3 className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-ink md:text-3xl">{words(llamaShowcase.title)}</h3>
            <p className="mt-3 text-sm leading-6 text-ink-secondary">{words(llamaShowcase.role)}</p>
            <PaperLine paper={llamaShowcase.paper} className="mt-4" />
            <ProjectSteps steps={llamaShowcase.steps} />
            <TagList items={llamaShowcase.tags} className="mt-5" />
          </div>

          <div className="min-w-0 border-t border-line-subtle pt-4">
            {/* " · " here is three monospace cells, each widened by the tracking. */}
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
              {joined(["One research", "Five awards"], "[--separator-width:calc(3ch+0.48em)]")}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {llamaAwards.map((award) => {
                const tone = medalTones[award.tone];
                return (
                  <li
                    key={award.name}
                    className="inline-flex items-center gap-2 rounded-lg border border-line-subtle bg-elevated/80 py-1 pl-1.5 pr-2.5 text-sm text-ink"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${tone.medal}`}
                      aria-hidden="true"
                    >
                      {award.medal}
                    </span>
                    <span className={`font-semibold ${tone.rank}`}>{award.rank}</span>
                    <span>{award.short}</span>
                  </li>
                );
              })}
            </ul>
            <Link href="/conference" className="link-arrow mt-3">
              {`看 ${llamaAwards.length} 項獎項證明`} <Arrow />
            </Link>
          </div>

          <div className="mt-1 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <Link href={llamaShowcase.primary.href} className="btn btn-primary w-full sm:w-auto">
              {llamaShowcase.primary.label} <Arrow />
            </Link>
            <a
              href={llamaShowcase.secondary.href}
              target="_blank"
              rel="noopener noreferrer"
              className="link-arrow self-center sm:self-auto"
            >
              {llamaShowcase.secondary.label} <Arrow kind="external" />
            </a>
          </div>
        </article>

        {/* One column like the LLaMA card, the figures and the stages under the title, then
            Problem / Method / Outcome. From xl the four figures share a row. */}
        <article
          data-reveal
          data-spotlight
          className="surface-panel grid items-start gap-5 rounded-2xl p-5 sm:p-6 md:px-8 md:py-7"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="inline-flex items-center rounded-lg border border-line-default bg-elevated px-2.5 py-1 font-mono text-sm font-medium text-ink-secondary">
                實習 @ {automationShowcase.company}
              </span>
              <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                {automationShowcase.eyebrow}
              </span>
            </div>
            <h3 className="mt-4 text-2xl font-semibold leading-tight tracking-tight text-ink md:text-3xl">{automationShowcase.title}</h3>
            <p className="mt-2 text-sm font-medium text-ink-secondary">{joined(automationShowcase.role.split(" · "))}</p>
          </div>

          <div className="min-w-0 space-y-5">
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line-subtle bg-white/[0.08] xl:grid-cols-4">
              {automationShowcase.metrics.map(([value, label]) => (
                <div key={label} className="flex flex-col justify-center bg-cell p-4 sm:px-5 sm:py-4 md:px-6 md:py-5">
                  {/* Labels wrap only between words ("Threads / 30 天瀏覽"), never inside one. */}
                  <dt className="order-last mt-1.5 break-keep text-balance text-sm leading-6 text-ink-secondary">{label}</dt>
                  <dd className="stat-value whitespace-nowrap text-2xl font-semibold tracking-tight tabular-nums text-ink sm:text-3xl md:text-4xl">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* The n8n panorama is unreadable at card size: the card shows its four stages and opens the panorama on demand. */}
            <WorkflowPreview
              label="4-stage workflow"
              stages={automationFlow}
              image={workflowOverview}
              alt="HReasy n8n AI 內容生成、審核、發布與成效回饋全景圖"
            >
              簡化流程，點 <ZoomHint /> 看完整 n8n 全景圖
            </WorkflowPreview>
          </div>

          <div className="min-w-0">
            <ProjectSteps steps={automationShowcase.steps} className="mt-1" />
            <TagList items={automationShowcase.tags} className="mt-5" />
            <div className="mt-6">
              <Link href={automationShowcase.primary.href} className={projectButtonClass}>
                {automationShowcase.primary.label} <Arrow />
              </Link>
            </div>
          </div>
        </article>
      </div>

      <div className="mt-10 border-t border-line-subtle pt-8">
        <MoreProjects heading="More research & projects" items={moreProjects} />
      </div>
    </>
  );
}
