import { automation, minutes, accuracy, gain, generation, relativeGain, human, essay } from "./project-facts";
import { files, sites } from "./site-links";
import SmartLink from "./smart-link";
import Link from "next/link";
import Arrow from "./arrow-icon";
import { joined } from "./components/line-breaks";
import { llamaAwards, medalTones } from "./llama-awards";
import { workflowInternship } from "./resume-highlights";

import AwardPill from "./components/award-pill";
import Medal from "./components/medal";
import ProjectNote from "./components/project-note";
import SectionHeader from "./components/section-header";
import TagList from "./components/tag-list";
import { words } from "./components/words";
import WorkflowPreview, { type WorkflowStage } from "./components/workflow-preview";
import MoreProjects, { type MoreProject } from "./more-projects";

import SystemDiagram from "./llama-marketing-system/system-diagram";
import workflowOverview from "./marketing-automation/images/hreasy-n8n-workflow-overview.webp";

const llamaShowcase = {
  eyebrow: "Case Study · Research",
  award: "CIIE 2025 最佳論文獎",
  title: "LLaMA 3 個人化行銷文案系統",
  role: "專題組長｜規劃研究進度與組員分工，每週彙整兩次進度報告。",
  paper: {
    lead: "論文｜CIIE 2025 · 口頭發表",
    detail: "基於 LLaMA 3 模型結合消費者偏好生成個人化產品行銷文案模式",
  },
  steps: [
    ["Problem", "同一個商品面對不同買家，原本的模板文案語氣都一樣，很難對上個別偏好。"],
    ["Method", "用 QLoRA 在 78K 筆行銷文本上微調 LLaMA 3 8B，搭配 TextRank、情感分析與分群抓出消費者偏好特徵。"],
    ["Outcome", `BLEU-4 ${generation.bleu4.ours}、METEOR ${generation.meteor.ours}，分別高出既有基準 ${relativeGain(generation.bleu4)} 與 ${relativeGain(generation.meteor)}；人工評估流暢性 ${human.fluency.toFixed(2)}、相關性 ${human.relevance.toFixed(2)}。`],
  ],
  tags: ["LLaMA 3", "QLoRA", "TextRank", "K-Means", "HDBSCAN"],
  primary: { label: "檢視案例", href: "/llama-marketing-system" as const },
  secondary: { label: "查看海報", href: files.graduationPoster },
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
    ["Problem", "人工寫稿與跨平台發布耗時，而且直接用影像模型產出的輪播圖，常出現文字亂碼或版面跑掉的問題。"],
    ["Method", "用 n8n 串接多路生成與審核流程，輪播圖改用 HTML 模板取代純生圖以穩住排版，並搭配 GA4 漏斗分析與 Fisher 檢定（BH 校正）篩選有效調整。"],
    ["Outcome", `實際串接 ${automation.platforms} 個平台共發出 ${automation.posts} 篇貼文，每篇處理時間從 ${automation.before} 分鐘降到 ${automation.after} 分鐘（成功率 ${automation.success}%），持續依 GA4 成效回饋迭代下一輪生成。`],
  ],
  metrics: [
    [minutes, "分鐘 / 篇"],
    [`${automation.success}%`, "執行成功率"],
    [String(automation.workflows), "n8n 工作流程"],
    [automation.views, "Threads 30 天瀏覽"],
  ],
  tags: ["n8n", "GA4", "Statistical Testing", "Workflow Automation"],
  primary: { label: "檢視案例", href: workflowInternship.href },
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
    note: { lead: "論文｜CIIE 2026", detail: "應用知識蒸餾與使用者意圖識別技術之智慧問答模式系統" },
    link: { label: "檢視案例", href: "/intent-qa-system" },
  },
  {
    eyebrow: "NLP · Research",
    title: "LSTM 作文評分與評語生成",
    summary: "用分類模型與 TF-IDF 為英文作文打分，再結合 ELMo、Bi-LSTM 與 LSTM 產出評語。",
    highlight: `F1 ${essay.f1} · SCC ${essay.scc} · PCC ${essay.pcc}`,
    note: {
      lead: "論文｜ICCCM 2026 · 東京 · 獲接受發表",
      detail: "An Objective Essay Scoring and Commentary Generation System with LSTM Model",
    },
    wide: true,
    link: { label: "查看細節", href: "/icccm" },
  },
  {
    eyebrow: "Live Demo",
    title: "4G SEO Entity Analysis Tool",
    // Stack as in app/skill-work-data.ts (SERP API, Google Sheets, Node.js, Vercel).
    summary: "用 Node.js 開發並部署在 Vercel 的分析小工具，透過 SERP API 抓搜尋結果的實體、比較關鍵詞差異，直接匯出整理好的表格到 Google Sheets。",
    note: { lead: "產出｜線上 Demo · Google Sheets" },
    highlight: "SERP API → Google Sheets",
    link: { label: "開啟線上 Demo", href: sites.seoDemo },
  },
  {
    eyebrow: "Data Analysis · Poster",
    title: "用電趨勢分析",
    // From the poster: daily kWh of sites A, C, E, G and I; a next-day forecast per site, more accurate
    // for A and C; anomalies located with box plots and Z-scores. LSTM as in app/home-content.ts and app/honor-student.
    summary: "整理 5 個廠域 2020–2023 年的每日用電資料（kWh），用箱型圖與 Z 分數抓出異常值，再以 LSTM 預測次日用電（A、C 廠域表現較穩）。",
    note: { lead: "範圍｜廠域 A · C · E · G · I" },
    highlight: "Python · Visualization",
    link: { label: "查看海報", href: files.electricityPoster },
  },
];

/** Problem / Method / Outcome: stacked, and three across from xl, where the column is wide enough. */
function ProjectSteps({ steps, className = "mt-5" }: { steps: string[][]; className?: string }) {
  return (
    <dl className={`grid gap-3 xl:grid-cols-3 xl:gap-6 ${className}`}>
      {steps.map(([label, value]) => (
        <div key={label} className="border-l-2 border-[rgb(var(--accent)/0.38)] pl-4">
          <dt className="mono-label">{label}</dt>
          <dd className="mt-1 text-[15px] leading-7 text-ink">{words(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Everything inside the homepage's #projects section; the section itself (anchor, spacing) stays in app/(home)/page.tsx. */
export default function ProjectsShowcase() {
  return (
    <>
      <SectionHeader
        eyebrow="Selected work"
        title="Projects"
        description="前兩個是目前最完整的系統實作，下方整理了其他研究論文與工具。"
      />

      <div className="mt-8 grid gap-6">
        {/* One column at every width: diagram, text, awards, links. Beside the homepage's sidebar the
            card is too narrow for two columns, which would shrink the diagram past reading; from xl
            only Problem / Method / Outcome sit three across. */}
        <article
          data-reveal
          data-spotlight
          className="surface-panel grid items-start gap-5 p-5 sm:p-6 md:px-8 md:py-7"
        >
          <figure className="mb-1 min-w-0">
            <div className="rounded-xl border border-line-subtle bg-cell shadow-[var(--shadow-card)]">
              <SystemDiagram />
            </div>
            <figcaption className="mt-3 text-sm text-ink-muted">
              {words("系統架構：資料 → 偏好分析 → LLaMA 3 → 評估（點圖可放大）")}
            </figcaption>
          </figure>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="mono-label">{llamaShowcase.eyebrow}</span>
              <AwardPill>{llamaShowcase.award}</AwardPill>
            </div>
            <h3 className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-ink md:text-3xl">{words(llamaShowcase.title)}</h3>
            <p className="mt-3 text-sm leading-6 text-ink-secondary">{words(llamaShowcase.role)}</p>
            <ProjectNote {...llamaShowcase.paper} color="text-ink-secondary" />
            <ProjectSteps steps={llamaShowcase.steps} />
            <TagList items={llamaShowcase.tags} className="mt-5" />
          </div>

          <div className="min-w-0 border-t border-line-subtle pt-4">
            {/* " · " here is three monospace cells, each widened by the tracking. */}
            <p className="mono-label">
              {joined(["One research", "Five awards"], "[--separator-width:2.28em]")}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {llamaAwards.map((award) => (
                <li
                  key={award.name}
                  className="inline-flex items-center gap-2 rounded-lg border border-line-subtle bg-elevated/80 py-1 pl-1.5 pr-2.5 text-sm text-ink"
                >
                  <Medal {...award} className="h-5 w-5 text-xs" />
                  <span className={`font-semibold ${medalTones[award.tone].rank}`}>{award.rank}</span>
                  <span>{award.short}</span>
                </li>
              ))}
            </ul>
            <Link href="/conference" className="link-arrow mt-3">
              查看證明 <Arrow />
            </Link>
          </div>

          <div className="mt-1 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <Link href={llamaShowcase.primary.href} className="btn btn-primary w-full sm:w-auto">
              {llamaShowcase.primary.label} <Arrow />
            </Link>
            <SmartLink href={llamaShowcase.secondary.href} className="link-arrow self-center sm:self-auto">
              {llamaShowcase.secondary.label} <Arrow kind="external" />
            </SmartLink>
          </div>
        </article>

        {/* One column like the LLaMA card, the figures and the stages under the title, then
            Problem / Method / Outcome. From xl the four figures share a row. */}
        <article
          data-reveal
          data-spotlight
          className="surface-panel grid items-start gap-5 p-5 sm:p-6 md:px-8 md:py-7"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="pill py-1 font-mono text-sm font-medium text-ink-secondary">
                實習 @ {automationShowcase.company}
              </span>
              <span className="mono-label">{automationShowcase.eyebrow}</span>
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
                  <dd className="stat-value whitespace-nowrap text-2xl text-ink sm:text-3xl md:text-4xl">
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
              {words("簡化流程，點擊放大檢視完整 n8n 全景圖")}
            </WorkflowPreview>
          </div>

          <div className="min-w-0">
            <ProjectSteps steps={automationShowcase.steps} className="mt-1" />
            <TagList items={automationShowcase.tags} className="mt-5" />
            <div className="mt-6">
              <Link href={automationShowcase.primary.href} className="btn btn-secondary w-full sm:w-auto">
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
