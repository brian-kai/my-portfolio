import Image from "next/image";
import Link from "next/link";
import Arrow, { arrowFor } from "./arrow-icon";
import { courseHonors, education, honorSharing, workflowInternship } from "./resume-highlights";
import { llamaAwards, medalTones } from "./llama-awards";
import { contactEmailDomain, contactEmailUser, githubUrl, linkedinUrl, pageMetadata, resumeHref, siteDescription, siteTitle } from "./site-config";

import ActiveSectionNav from "./active-section-nav";
import BackToTop from "./back-to-top";
import CertificateGrid, { type Certificate } from "./certificate-grid";
import PageBackdrop from "./components/page-backdrop";
import SectionHeader from "./components/section-header";
import TagList from "./components/tag-list";
import ContactLinks from "./contact-links";
import ExperienceTimeline, { type ExperienceItemData } from "./experience-timeline";
import LightboxImage from "./lightbox-image";
import MobileMenu from "./mobile-menu";
import PageReveal from "./page-reveal";
import ProjectShowcaseFilter, { type MoreProject, type MoreProjectPaper } from "./project-showcase-filter";
import ScrollProgress from "./scroll-progress";
import SiteBrand from "./site-brand";
import SkillWorkMatrix from "./skill-work-matrix";
import SmartLink from "./smart-link";

import llamaSystemDiagram from "./llama-marketing-system/images/llama-system-diagram.svg";
import workflowOverview from "./marketing-automation/images/hreasy-n8n-workflow-overview.webp";
import aiatclCertificate from "./image/AIATCL.jpg";
import aboutPortrait from "./image/honor-student-portrait.jpg";
import aiCertificate from "./image/ai-certificate.png";
import googleCertificate from "./image/google-certificate.png";
import toeicCertificate from "./image/toeic-score-report.png";

export const metadata = pageMetadata("/", siteTitle, siteDescription);

const navItems = [
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Skills", href: "#skills" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

const certificates: Certificate[] = [
  {
    title: "Microsoft AI & ML Engineering",
    issuer: "Coursera / Microsoft",
    image: aiCertificate,
    verifyHref: "https://coursera.org/verify/professional-cert/4U9PB4UL4IW4",
    issued: "Apr 2, 2026",
    metric: { value: "5", label: "courses" },
    tags: ["Machine Learning", "Azure", "AI Agents"],
  },
  {
    title: "AIA Talent Certification in AI Literacy",
    issuer: "Taiwan AI Academy",
    image: aiatclCertificate,
    href: "/file/AIATCL.pdf",
    issued: "Apr 18, 2026",
    expires: "Apr 18, 2028",
    credentialId: "CL2504-D017",
    metric: { value: "95", label: "AIATCL exam score" },
    tags: ["AI Literacy", "AIATCL", "Valid 2 years"],
  },
  {
    title: "Google Data Analytics",
    issuer: "Coursera / Google",
    image: googleCertificate,
    verifyHref: "https://coursera.org/verify/professional-cert/R3Y99VZP1AB4",
    issued: "Mar 5, 2026",
    metric: { value: "9", label: "courses" },
    tags: ["Data Analytics", "SQL", "Python"],
  },
  {
    title: "TOEIC Listening & Reading",
    issuer: "ETS TOEIC",
    image: toeicCertificate,
    href: "/file/toeic-score-report.pdf",
    issued: "Apr 26, 2026",
    metric: { value: "845", label: "L465 · R380" },
    tags: ["English", "Listening", "Reading"],
  },
];

// Newest first; the internship leads the two entries that ended in 2026.09.
const experiences: ExperienceItemData[] = [
  {
    period: workflowInternship.meta.split("｜")[1],
    kind: "Work",
    title: workflowInternship.title,
    org: "ZOUSTEC Technologies Co., Ltd.",
    description: workflowInternship.description,
    href: workflowInternship.href,
    action: workflowInternship.action,
  },
  {
    period: honorSharing.meta.split("｜")[1],
    kind: "Speaking",
    title: honorSharing.title,
    org: "逢甲大學",
    description: honorSharing.description,
    href: honorSharing.href,
    action: honorSharing.action,
  },
  {
    period: "2025.09–2026.01",
    kind: "Teaching",
    title: "決策與數據分析 課程助教",
    org: "逢甲大學工業工程與系統管理學系｜114-1 學期",
    description: "指導學生以 R 進行資料前處理、探索性分析、模型建構與評估，並協助作業討論與學生問題釐清。",
  },
  {
    period: "2025.08–2026.08",
    kind: "Research",
    title: "國科會研究計畫助理",
    org: "逢甲大學｜以 LLaMA 3 模型與 Myers 演算法進行程式碼版本差異註解生成模式",
    description:
      "整合 Myers Diff 演算法、深度學習分類與 LLaMA 3，建立自動化程式碼變更註解流程，支援程式碼審查與軟體維護；以 Python 處理 GitHub 程式碼變更資料，包含修改前後程式碼擷取、diff 區塊辨識與模型訓練資料集整理。並協助研究資料彙整、研究經費報帳與核銷，累積研究行政與協調經驗。",
  },
  {
    period: "2025.02–2026.06",
    kind: "Teaching",
    title: "資料庫設計 課程助教",
    org: "逢甲大學工業工程與系統管理學系｜113-2、114-2 學期",
    description: "協助課程教學、夜間輔導、作業討論與學生問題釐清，內容涵蓋關聯式綱要設計、SQL 查詢、正規化與資料庫管理。",
    href: "/database-design-tutoring",
    action: "看照片",
  },
  {
    period: "2024.08–2025.07",
    kind: "Club",
    title: "系學會活動組長",
    org: "逢甲大學工業工程與系統管理學系系學會｜113 學年度",
    description:
      "擔任抽直屬、聖誕傳情副召與文化季攤販長，負責活動企劃、表單與流程設計、攤位規劃及人員排班，並協辦運動週、耶誕晚會與工工之夜等系上活動，獲頒系學會服務獎狀。",
    href: "/student-association",
    action: "看社團紀錄",
  },
  {
    period: "2024.07–2025.07",
    kind: "Teaching",
    title: "國中補習班理化助教",
    org: "臺中市私立佳華文理補習班-中科旗艦校",
    description: "協助課堂進行、學生課業輔導與理化概念說明，培養將複雜概念拆解並清楚表達的能力。",
  },
];

const recognitions = [
  {
    kind: "Honor Student",
    title: "校級榮譽學生",
    detail: "逢甲大學 2026 屆，學業表現、專題參與與校內發展的綜合肯定",
    date: "2026.06",
    href: "/honor-student",
    featured: true,
  },
  {
    kind: "Course Honors",
    title: "課程優異表現 ×2",
    detail: `${courseHonors
      .map((honor) => `${honor.title.replace(" 課程優異表現", "")}（${honor.date}）`)
      .join("、")}｜${courseHonors[0].issuer}`,
    date: "2024–2025",
    href: undefined as string | undefined,
    featured: false,
  },
  {
    kind: "Leadership",
    title: "系學會活動組長",
    detail: "工業工程與系統管理學系系學會：活動規劃、流程安排與現場執行",
    date: "2024–2025",
    href: "/student-association",
    featured: false,
  },
];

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
    ["Outcome", "BLEU-4 14.44、METEOR 23.62，分別比已發表的基準高 27% 與 64%；人工評估流暢性 0.89、相關性 0.80。"],
  ],
  tags: ["LLaMA 3", "QLoRA", "TextRank", "K-Means", "HDBSCAN"],
  primary: { label: "看案例研究", href: "/llama-marketing-system" },
  secondary: { label: "研究海報", href: "/file/graduation-project-poster.pdf" },
};

const automationShowcase = {
  eyebrow: "Automation",
  company: "ZOUSTEC",
  role: `${workflowInternship.title} · ${workflowInternship.meta.split("｜")[1]}`,
  title: "AI 行銷內容自動化",
  steps: [
    ["Problem", "人工製作與發布內容耗時，且影像模型產出的輪播圖常有文字與版面錯誤。"],
    ["Method", "n8n 自動化流程、GA4 漏斗分析、Fisher 精確檢定與 Benjamini–Hochberg 校正、HTML 輪播圖模板。"],
    ["Outcome", "串接 AI 生成、AI 審核與 4 個發布平台，發布 128 篇，並以 GA4 數據回饋持續改善。"],
  ],
  metrics: [
    ["30→2", "分鐘 / 篇"],
    ["97.1%", "執行成功率"],
    ["51", "n8n 工作流程"],
    ["22,761", "Threads 30 天瀏覽"],
  ],
  tags: ["n8n", "GA4", "Statistical Testing", "Workflow Automation"],
  primary: { label: "看案例研究", href: "/marketing-automation" },
};

// Research projects carry their paper here, so the papers need no section of their own.
const moreProjects: MoreProject[] = [
  {
    eyebrow: "NLP · Research",
    category: "research",
    award: "CIIE 2026 最佳論文獎",
    featured: true,
    title: "知識蒸餾 × 意圖辨識問答系統",
    summary: "以 73,828 句的 soft label 將微調後的 GPT-OSS-20B 蒸餾為輕量 BiLSTM 進行意圖分類，並以 69,476 組 QA 微調 Gemma 4-E4B。",
    highlight: "Accuracy 88.13% → 92.76%",
    stat: { value: "92.76%", label: "意圖分類 Accuracy（蒸餾前 88.13%）" },
    comparison: {
      label: "意圖分類準確率",
      valueText: "92.76%",
      percent: 92.76,
      secondaryPercent: 88.13,
      secondaryText: "蒸餾前基準 88.13%",
      deltaText: "+4.63 pp",
    },
    paper: { venue: "CIIE 2026", title: "應用知識蒸餾與使用者意圖識別技術之智慧問答模式系統" },
    link: { label: "看案例研究", href: "/intent-qa-system" },
  },
  {
    eyebrow: "NLP · Research",
    category: "research",
    title: "LSTM 作文評分與評語生成",
    summary: "以分類模型與 TF-IDF 特徵為英文作文客觀評分，並結合 ELMo、Bi-LSTM 與 LSTM 生成評語。",
    highlight: "F1 0.79 · SCC 0.790 · PCC 0.749",
    paper: {
      venue: "ICCCM 2026 · 東京 · 獲接受發表",
      title: "An Objective Essay Scoring and Commentary Generation System with LSTM Model",
    },
    link: { label: "看研究細節", href: "/icccm" },
  },
  {
    eyebrow: "Live Demo",
    category: "tools",
    title: "4G SEO Entity Analysis Tool",
    summary: "串接 SERP API 擷取實體並比較關鍵詞，輸出結構化洞察到 Google Sheets。",
    highlight: "SERP API → Google Sheets",
    link: { label: "開啟線上 Demo", href: "https://seo-entity-tool-3lm5u8i6p-kevins-projects-7a74b0ff.vercel.app" },
  },
  {
    eyebrow: "Data Analysis · Poster",
    category: "tools",
    title: "用電趨勢分析",
    summary: "整理 2020–2023 年每日用電資料，以 Python 進行趨勢分析、異常檢測與模型訓練。",
    highlight: "Python · Visualization",
    link: { label: "看海報", href: "/file/electricity-usage-trend-analysis-poster.pdf" },
  },
];

const projectButtonClass = "btn btn-secondary w-full sm:w-auto";

/** Shared page width: the nav and every section use it, so their left edges line up. */
const container = "mx-auto max-w-[82rem]";

function ProjectSteps({ steps }: { steps: string[][] }) {
  return (
    <dl className="mt-6 grid gap-4">
      {steps.map(([label, value]) => (
        <div key={label} className="border-l-2 border-[rgb(var(--accent)/0.38)] pl-4">
          <dt className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
            {label}
          </dt>
          <dd className="mt-1 text-[15px] leading-7 text-ink">{value}</dd>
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
      <span className="block">{paper.title}</span>
    </p>
  );
}

const heroProof = [
  {
    label: "Competition",
    value: "1st Place",
    detail: "2026 全國工業工程與管理大學生專題論文競賽",
    href: "/conference#first-place",
    action: "看證明",
    highlight: true,
  },
  {
    label: "CIIE 2026",
    value: "Best Paper",
    detail: "知識蒸餾 × 意圖辨識問答系統",
    href: "/intent-qa-system#award",
    action: "看證明",
    highlight: true,
  },
  {
    label: "CIIE 2025",
    value: "Best Paper",
    detail: "LLaMA 3 個人化行銷文案系統",
    href: "/conference#best-paper",
    action: "看證明",
    highlight: true,
  },
  {
    label: "Automation",
    value: "30→2 分",
    detail: "n8n 自動化後每篇內容處理時間",
    href: "/marketing-automation",
    action: "看案例",
  },
];

const aboutIntro = {
  lead: "我從工業工程的系統思維出發，用資料與 AI 把問題拆清楚、做出能實際使用的解法。",
  paragraphs: [
    "工業工程讓我習慣從流程與系統的角度看問題。在資料分析、工程統計與決策分析等課程，以及用 LSTM 預測用電趨勢的 AI 課程專題中，我發現自己最享受用資料和模型解決問題的過程，也因此一路投入 NLP 與 LLM 的研究與實作。",
    "合作時，我最在意溝通與把事情講清楚。擔任畢業專題組長時，模型訓練一度卡關，我主動請教學長姐、查閱文獻，重新調整資料處理與超參數，直到模型穩定；擔任助教的經驗，也讓我習慣把複雜的概念轉成別人聽得懂的說明。",
  ],
};

const beyondCode = [
  {
    title: "帶團隊",
    points: [
      ["畢業專題組長", "規劃研究方向與進度，安排分工，每週彙整兩次進度報告"],
      ["系學會活動組長", "擔任抽直屬、聖誕傳情副召與文化季攤販長，負責流程與人員協調"],
    ],
    link: { label: "看經歷", href: "#experience" },
  },
  {
    title: "教別人",
    points: [
      ["資料庫設計、決策與數據分析助教", "協助 SQL 與 R 的作業討論與學生問題釐清"],
      ["補習班理化助教", "把複雜概念轉化為容易理解的內容"],
    ],
    link: { label: "看助教經歷", href: "/database-design-tutoring" },
  },
  {
    title: "分享與表達",
    points: [
      ["榮譽學生經驗分享會受邀講者", "向約 100 位大一新生分享課程規劃、競賽經驗與研究入門"],
      ["研討會發表", "於 CIIE 2025 口頭發表畢業專題研究成果"],
    ],
    link: { label: "看分享會", href: "/honor-student#sharing-session" },
  },
];

export default function Home() {
  return (
    <main id="portfolio-home" className="relative min-h-screen overflow-x-hidden bg-canvas text-ink [overflow-wrap:anywhere]">
      <PageBackdrop theme="emerald" />
      <PageReveal />

      <nav className="z-nav fixed inset-x-0 top-0 border-b border-line-subtle bg-[var(--bg-nav)] backdrop-blur-xl">
        <div className={`${container} flex items-center justify-between gap-3 px-4 py-3 md:px-8`}>
          <MobileMenu items={navItems} />

          <SiteBrand />

          <ActiveSectionNav items={navItems} />

          <a href={resumeHref} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm shrink-0">
            Resume
          </a>
        </div>
        <ScrollProgress />
      </nav>
      {/* Where the "skip to content" link in the root layout lands. */}
      <span id="content" tabIndex={-1} />

      <section className="relative isolate overflow-hidden pt-16">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_22%_18%,rgb(var(--accent)/0.07),transparent_65%)]"
          aria-hidden="true"
        />

        <div className={`relative ${container} grid min-h-[82dvh] items-center gap-10 px-5 py-12 sm:px-6 md:px-8 md:py-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(24rem,0.9fr)] xl:grid-cols-[minmax(0,1.1fr)_minmax(28rem,0.9fr)] xl:gap-14`}>
          <div className="hero-intro max-w-3xl">
            <p className="mb-4 text-base text-ink-secondary md:text-lg">
              Hi, I&apos;m <span className="font-semibold text-ink">Kevin Huang</span>{" "}
              <span aria-hidden="true">👋</span>
            </p>

            <h1 className="text-[2.45rem] font-black leading-[1.05] tracking-[-0.03em] text-ink min-[360px]:text-[2.6rem] sm:text-5xl md:text-6xl xl:text-[4.25rem]">
              NLP / LLM
              <span className="block text-[rgb(var(--accent))]">AI Engineer</span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-ink-secondary md:text-lg">
              逢甲大學工業工程碩士生（4+1 學碩一貫，預計 2027.07 畢業），結合 LLM 應用與 AI 工作流程自動化：
              從模型微調與評估，到實際上線運作的自動化系統。
            </p>

            <div className="mt-6 inline-flex max-w-full items-center gap-2.5 rounded-lg border border-[rgb(var(--accent)/0.28)] bg-[rgb(var(--accent)/0.07)] px-3.5 py-2 text-sm font-semibold text-ink">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[rgb(var(--accent))]" aria-hidden="true" />
              <span>Open to AI Engineer / AI Product Associate</span>
            </div>

            {/* Phones get the two main actions side by side (Contact stays in the menu),
                which keeps the proof panel below within the first screen. */}
            <div className="mt-8 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center">
              <a href="#projects" className="btn btn-primary btn-lg px-3 sm:px-6">
                看作品
              </a>
              <a
                href={resumeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-lg px-3 sm:px-6"
              >
                履歷 <Arrow kind="external" />
              </a>
              <a href="#contact" className="btn btn-ghost btn-lg hidden sm:inline-flex">
                聯絡我 <Arrow />
              </a>
            </div>
          </div>

          <aside aria-labelledby="selected-proof" className="hero-panel surface-panel overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-line-subtle bg-white/[0.02] px-5 py-3.5">
              <h2 id="selected-proof" className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[rgb(var(--accent))]">
                Selected proof
              </h2>
              <span className="text-sm font-medium text-ink-muted">點擊看證據</span>
            </div>
            <ul className="grid grid-cols-2 gap-px bg-white/[0.08]">
              {heroProof.map((proof) => (
                <li key={proof.label} className="bg-cell">
                  <Link
                    href={proof.href}
                    className="group flex h-full flex-col p-3.5 transition-colors duration-150 hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[rgb(var(--accent)/0.75)] min-[360px]:p-4 sm:p-5 md:p-6 lg:p-5 xl:p-6"
                  >
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
                      {proof.label}
                    </span>
                    {/* Sized so "Best Paper" stays on one line in the narrower lg column and 320px cells. */}
                    <span
                      className={`stat-value mt-2.5 text-xl font-black leading-tight tracking-tight tabular-nums min-[380px]:text-2xl sm:text-3xl md:text-[2.1rem] lg:text-[1.7rem] xl:text-[2.1rem] ${
                        proof.highlight ? "text-amber-300" : "text-ink"
                      }`}
                    >
                      {proof.value}
                    </span>
                    <span className="mt-2 text-sm leading-6 text-ink-secondary">{proof.detail}</span>
                    <span className="link-arrow mt-auto pt-3">
                      {proof.action} <Arrow kind={arrowFor(proof.href)} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      <div className="border-y border-line-subtle bg-subtle">
        <section id="projects" className={`relative ${container} px-5 py-16 sm:px-6 md:px-8 md:py-24`}>
          <SectionHeader
            eyebrow="Selected work"
            title="Projects"
            description="主力專案以系統架構與量化成果呈現完整脈絡，其他研究與作品整理在下方，論文資訊直接寫在各專案上。"
          />

          <div className="mt-10 grid gap-8">
            <article
              data-reveal
              className="surface-panel grid items-center gap-8 rounded-2xl p-5 sm:p-6 md:p-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-10"
            >
              <figure className="min-w-0">
                <div className="overflow-hidden rounded-xl border border-line-subtle bg-cell shadow-[var(--shadow-card)]">
                  <LightboxImage
                    src={llamaSystemDiagram}
                    alt="LLaMA 3 個人化產品行銷文案生成系統架構圖"
                    sizes="(min-width: 1024px) 640px, 100vw"
                    surface="paper"
                    roundedClassName="rounded-xl"
                    className="h-auto w-full"
                  />
                </div>
                <figcaption className="mt-3 text-sm text-ink-muted">
                  系統架構：資料 → 偏好分析 → LLaMA 3 → 評估（點圖可放大）
                </figcaption>
              </figure>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
                    {llamaShowcase.eyebrow}
                  </span>
                  <span className="inline-flex items-center rounded-md border border-amber-300/35 bg-amber-300/10 px-2.5 py-0.5 text-sm font-bold text-amber-200">
                    ★ {llamaShowcase.award}
                  </span>
                </div>
                <h3 className="mt-3 text-2xl font-bold leading-tight text-ink md:text-3xl">{llamaShowcase.title}</h3>
                <p className="mt-3 text-sm leading-6 text-ink-secondary">{llamaShowcase.role}</p>
                <PaperLine paper={llamaShowcase.paper} className="mt-4" />
                <ProjectSteps steps={llamaShowcase.steps} />
                <TagList items={llamaShowcase.tags} className="mt-6" />
                <div className="mt-6 border-t border-line-subtle pt-5">
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    One research · Five awards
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
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-black ${tone.medal}`}
                            aria-hidden="true"
                          >
                            {award.medal}
                          </span>
                          <span className={`font-bold ${tone.rank}`}>{award.rank}</span>
                          <span>{award.short}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <Link href="/conference" className="link-arrow mt-3">
                    看 5 項獎項證明 <Arrow />
                  </Link>
                </div>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                  <Link href={llamaShowcase.primary.href} className={projectButtonClass}>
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
              </div>
            </article>

            <article
              data-reveal
              className="surface-panel grid items-center gap-8 rounded-2xl p-5 sm:p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-10"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="inline-flex items-center rounded-lg border border-amber-300/30 bg-amber-300/[0.08] px-2.5 py-1 font-mono text-sm font-semibold text-amber-200">
                    實習 @ {automationShowcase.company}
                  </span>
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
                    {automationShowcase.eyebrow}
                  </span>
                </div>
                <h3 className="mt-4 text-2xl font-bold leading-tight text-ink md:text-3xl">{automationShowcase.title}</h3>
                <p className="mt-2 text-sm font-semibold text-amber-200">{automationShowcase.role}</p>
                <ProjectSteps steps={automationShowcase.steps} />
                <TagList items={automationShowcase.tags} className="mt-6" />
                <div className="mt-7">
                  <Link href={automationShowcase.primary.href} className={projectButtonClass}>
                    {automationShowcase.primary.label} <Arrow />
                  </Link>
                </div>
              </div>

              <div className="min-w-0 space-y-5">
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line-subtle bg-white/[0.08]">
                  {automationShowcase.metrics.map(([value, label], index) => (
                    <div key={label} className="flex flex-col justify-center bg-cell p-4 sm:px-5 sm:py-4 md:px-6 md:py-5">
                      <dt className="order-last mt-1.5 text-sm text-ink-muted">{label}</dt>
                      <dd
                        className={`stat-value text-2xl font-black tracking-tight tabular-nums sm:text-3xl md:text-4xl ${
                          index === 0 ? "text-amber-300" : "text-ink"
                        }`}
                      >
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <figure className="min-w-0">
                  <div className="overflow-hidden rounded-xl border border-line-subtle bg-cell shadow-[var(--shadow-card)]">
                    <LightboxImage
                      src={workflowOverview}
                      alt="HReasy n8n AI 內容生成、審核、發布與成效回饋全景圖"
                      sizes="(min-width: 1024px) 640px, 100vw"
                      surface="dark"
                      roundedClassName="rounded-xl"
                      className="h-auto w-full"
                    />
                  </div>
                  <figcaption className="mt-2.5 text-sm text-ink-muted">
                    完整流程全景圖：51 個 n8n 工作流程與 4 平台自動發布回饋（點圖可放大）
                  </figcaption>
                </figure>
              </div>
            </article>
          </div>

          <div className="mt-12 border-t border-line-subtle pt-10">
            <ProjectShowcaseFilter items={moreProjects} />
          </div>
        </section>
      </div>

      <section id="experience" className={`relative ${container} px-5 py-16 sm:px-6 md:px-8 md:py-20`}>
        <SectionHeader
          eyebrow="Education · Work · Certificates"
          title="Experience"
          className="mb-10"
        />

        <h3 className="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">
          Education
        </h3>
        <ul data-reveal-group className="mb-12 grid gap-4 md:grid-cols-2">
          {education.map((item) => (
            <li
              key={item.degree}
              className="surface-card flex h-full flex-col p-5 md:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-ink-secondary">{item.school}</span>
                <span className="font-mono text-sm font-semibold tabular-nums text-ink-muted">{item.period}</span>
              </div>
              <p className="mt-3 text-lg font-bold leading-snug text-ink">{item.degree}</p>
              <p className="mt-1.5 text-sm font-semibold text-ink">{item.detail}</p>
              <p className="mt-1 text-sm leading-6 text-ink-secondary">{item.note}</p>
            </li>
          ))}
        </ul>

        <h3 id="student-association" className="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">
          Honors &amp; leadership
        </h3>
        <ul data-reveal-group className="grid gap-4 md:grid-cols-3">
          {recognitions.map((item) => {
            const body = (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className={`font-mono text-xs font-semibold uppercase tracking-[0.16em] ${item.featured ? "text-amber-300" : "text-ink-muted"}`}>
                    {item.kind}
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-ink-muted">{item.date}</span>
                </div>
                <p className="mt-3 text-lg font-bold leading-snug text-ink">{item.title}</p>
                <p className="mt-1.5 text-sm leading-6 text-ink-secondary">{item.detail}</p>
                {item.href ? (
                  <span className="link-arrow mt-auto pt-4">查看 <Arrow /></span>
                ) : null}
              </>
            );
            const cardClass = `${item.href ? "surface-card-interactive" : "surface-card"} flex h-full flex-col p-5 md:p-6 ${
              item.featured
                ? "border-amber-300/35 bg-[linear-gradient(150deg,rgb(251_191_36/0.09),rgb(255_255_255/0.02)_60%)]"
                : ""
            }`;
            return (
              <li key={item.title}>
                {item.href ? (
                  <Link
                    href={item.href}
                    className={`${cardClass} pressable motion-reduce-transform group`}
                  >
                    {body}
                  </Link>
                ) : (
                  <div className={cardClass}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>

        <ExperienceTimeline items={experiences} />

        <div id="certificates" className="mt-14">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">
              Certificates
            </h3>
            <p className="text-sm leading-6 text-ink-secondary">點擊卡片可檢視完整證書。</p>
          </div>
          <CertificateGrid certificates={certificates} />
        </div>
      </section>

      <div className="border-y border-line-subtle bg-subtle">
        <section id="skills" data-reveal className={`relative ${container} px-5 py-16 sm:px-6 md:px-8 md:py-20`}>
          <SkillWorkMatrix />
        </section>
      </div>

      <section id="about" className={`relative ${container} px-5 py-16 sm:px-6 md:px-8 md:py-20`}>
        <SectionHeader
          eyebrow="Background"
          title="About Me"
          className="mb-10"
        />

        <div className="grid items-start gap-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12 xl:gap-16">
          <div className="lg:sticky lg:top-24">
            <figure
              data-reveal
              className="relative h-[24rem] overflow-hidden rounded-2xl border border-line-subtle bg-cell shadow-[var(--shadow-panel)] sm:h-[30rem] lg:h-auto lg:aspect-[4/5]"
            >
              <Image
                src={aboutPortrait}
                alt="Kevin Huang 畢業照"
                sizes="(min-width: 1024px) 320px, 100vw"
                className="h-full w-full object-cover object-[50%_18%]"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[var(--bg-canvas)] via-[rgb(9_9_11/0.72)] to-transparent px-5 pb-4 pt-16">
                <span className="block text-lg font-bold text-ink">Kevin Huang | 黃凱浚</span>
                <span className="mt-1 block font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-secondary">
                  NLP / LLM AI Engineer
                </span>
              </figcaption>
            </figure>

            <div className="surface-inset mt-3 px-4 py-3 text-sm leading-6">
              <p className="font-semibold text-emerald-300">逢甲大學 4+1 碩士班</p>
              <p className="mt-0.5 font-mono text-ink-muted">NLP · LLM · Automation · Taichung, Taiwan</p>
            </div>
          </div>

          <div className="min-w-0">
            <p data-reveal lang="zh-Hant" className="max-w-[34em] text-xl font-semibold leading-9 text-ink md:text-2xl md:leading-10">
              {aboutIntro.lead}
            </p>
            <div data-reveal className="mt-5 grid gap-4">
              {aboutIntro.paragraphs.map((paragraph) => (
                <p key={paragraph} lang="zh-Hant" className="max-w-[44em] text-base leading-8 text-ink-secondary">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-line-subtle pt-10">
          <p className="mb-5 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">
            Beyond the code
          </p>
          <div data-reveal-group className="grid gap-4 md:grid-cols-3">
            {beyondCode.map((card) => (
              <article
                key={card.title}
                className="surface-card flex h-full flex-col p-5 md:p-6"
              >
                <h3 className="text-lg font-bold text-ink">{card.title}</h3>
                <ul className="mt-4 grid gap-3">
                  {card.points.map(([role, detail]) => (
                    <li key={role} className="flex gap-3 text-sm leading-6 text-ink-secondary">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[rgb(var(--accent))]" aria-hidden="true" />
                      <span>
                        <span className="font-semibold text-ink">{role}</span>
                        <span className="block">{detail}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <Link href={card.link.href} className="link-arrow mt-auto pt-5">
                  {card.link.label} <Arrow kind={arrowFor(card.link.href)} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className={`relative ${container} px-5 py-16 sm:px-6 md:px-8 md:py-24`}>
        <div
          data-reveal
          className="surface-panel grid grid-cols-[minmax(0,1fr)] items-center gap-10 rounded-2xl bg-[linear-gradient(135deg,rgb(var(--accent)/0.08),var(--bg-surface)_50%,rgb(251_191_36/0.04))] p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:gap-14"
        >
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[rgb(var(--accent))]">
              <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.6)]" aria-hidden="true" />
              <span>Contact</span>
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-[-0.025em] text-ink md:text-4xl">Let&apos;s Connect</h2>
            <p className="mt-5 max-w-xl text-base leading-8 text-ink-secondary md:text-lg">
              我正在尋找 AI Engineer / AI Product Associate 相關職位，也歡迎專題合作與研究交流。如果你對我的作品、研究或技術背景有興趣，歡迎與我聯繫。
            </p>
            <div className="mt-6 inline-flex max-w-full items-center gap-2.5 rounded-lg border border-[rgb(var(--accent)/0.28)] bg-[rgb(var(--accent)/0.07)] px-3.5 py-2 text-sm font-semibold text-ink">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[rgb(var(--accent))]" aria-hidden="true" />
              <span>Open to AI Engineer / AI Product Associate</span>
            </div>
          </div>

          <ContactLinks
            emailUser={contactEmailUser}
            emailDomain={contactEmailDomain}
            github={githubUrl}
            linkedin={linkedinUrl || undefined}
            resumeHref={resumeHref}
          />
        </div>
      </section>

      <BackToTop />

      <footer className="relative border-t border-line-subtle bg-canvas">
        <div className={`${container} flex flex-col gap-6 px-5 py-10 text-sm text-ink-muted sm:px-6 md:px-8 lg:flex-row lg:items-center lg:justify-between`}>
          <div>
            <SiteBrand subtitleClassName="hidden sm:block" />
            <p className="mt-3 text-xs text-ink-muted">© 2026 Kevin Huang | Kai-Chun Huang. All rights reserved.</p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-sm py-1 text-ink-muted transition-colors duration-150 hover:text-[rgb(var(--accent))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]"
              >
                {item.label}
              </a>
            ))}
            <span className="hidden h-3.5 w-px bg-line-default sm:inline-block" aria-hidden="true" />
            <SmartLink
              href={githubUrl}
              className="inline-flex items-center gap-1 rounded-sm py-1 text-ink-secondary transition-colors duration-150 hover:text-[rgb(var(--accent))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]"
            >
              GitHub <Arrow kind="external" />
            </SmartLink>
            <SmartLink
              href={resumeHref}
              className="inline-flex items-center gap-1 rounded-sm py-1 text-ink-secondary transition-colors duration-150 hover:text-[rgb(var(--accent))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]"
            >
              Resume <Arrow kind="external" />
            </SmartLink>
          </nav>
        </div>
      </footer>
    </main>
  );
}
