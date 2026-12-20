import { minutes } from "./project-facts";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import Arrow, { arrowFor } from "./arrow-icon";
import { graduation, honorMonth, courseHonors, education, honorSharing, workflowInternship } from "./resume-highlights";
import { contactEmailDomain, contactEmailUser, githubUrl, linkedinUrl, pageMetadata, resumeHref, siteDescription, siteTitle } from "./site-config";

import BackToTop from "./back-to-top";
import CertificatesSection from "./certificates-section";
import DateRange from "./components/date-range";
import PageBackdrop from "./components/page-backdrop";
import ProofGrid, { type HeroProofItem } from "./components/proof-grid";
import ScrollToHash from "./components/scroll-to-hash";
import { keepTail, phrases } from "./components/line-breaks";
import SectionHeader from "./components/section-header";
import StatusBadge from "./components/status-badge";
import ContactLinks from "./contact-links";
import ExperienceTimeline, { type ExperienceItemData } from "./experience-timeline";
import MobileMenu from "./mobile-menu";
import PageReveal from "./page-reveal";
import ProjectsShowcase from "./projects-showcase";
import ScrollProgress from "./scroll-progress";
import SideNav from "./side-nav";
import SidebarSocial from "./sidebar-social";
import BrandLogo from "@/components/BrandLogo";
import SiteFooter from "./site-footer";
import SkillWorkMatrix from "./skill-work-matrix";

import aboutPortrait from "./image/honor-student-portrait.jpg";

export const metadata = pageMetadata("/", siteTitle, siteDescription);

// Every section in page order, for the sidebar nav (numbered 01–07), the menu drawer and the footer.
// In page order: the sidebar's numbers and the reading-line rule both follow it.
const navItems = [
  { label: "About", href: "#about" },
  { label: "Proof", href: "#proof" },
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Certificates", href: "#certificates" },
  { label: "Skills", href: "#skills" },
  { label: "Contact", href: "#contact" },
];

// Phones and tablets: full-width sections, the first two on bands. From lg: the right column, no
// side padding, the sections ruled off by a hairline and 80px apart (40px each side of the rule).
const sectionClass = "relative px-5 py-12 sm:px-6 md:px-8 md:py-16 lg:px-0 lg:py-10";
const ruledClass = "lg:border-t lg:border-white/[0.06]";
const bandClass = "border-y border-line-subtle bg-subtle lg:border-y-0 lg:bg-transparent";

// Newest first; the internship leads the two entries that ended in 2026.09.
const experiences: ExperienceItemData[] = [
  {
    period: workflowInternship.period,
    kind: "Work",
    title: workflowInternship.title,
    org: "ZOUSTEC Technologies Co., Ltd.",
    description: workflowInternship.description,
    href: workflowInternship.href,
    action: workflowInternship.action,
    featured: true,
  },
  {
    period: honorSharing.period,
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
    org: "逢甲大學工業工程與系統管理學系",
    term: "114-1 學期",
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
    org: "逢甲大學工業工程與系統管理學系",
    term: "113-2、114-2 學期",
    description: "協助課程教學、夜間輔導、作業討論與學生問題釐清，內容涵蓋關聯式綱要設計、SQL 查詢、正規化與資料庫管理。",
    href: "/database-design-tutoring",
    action: "看照片",
  },
  {
    period: "2024.08–2025.07",
    kind: "Club",
    title: "系學會活動組長",
    org: "逢甲大學工業工程與系統管理學系系學會",
    term: "113 學年度",
    description:
      "擔任抽直屬、聖誕傳情副召與文化季攤販長，負責活動企劃、表單與流程設計、攤位規劃及人員排班，並協辦運動週、耶誕晚會與工工之夜等系上活動。",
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

// Awards only; leadership roles live in the timeline. The service award carries the
// #student-association anchor that the /student-association page links back to.
const recognitions: {
  kind: string;
  title: string;
  /** Text ends held together (keepTail); a node sets its own line breaks. */
  detail: string | ReactNode;
  date: string;
  href?: string;
  /** For an award with no page: a static line where the linked cards show 查看. */
  note?: string;
  featured: boolean;
  id?: string;
}[] = [
  {
    kind: "Honor Student",
    title: "校級榮譽學生",
    detail: "逢甲大學 2026 屆，學業表現、專題參與與校內發展的綜合肯定",
    date: honorMonth,
    href: "/honor-student",
    featured: true,
  },
  {
    kind: "Course Honors",
    title: "課程優異表現 ×2",
    // A course never parts from its date: a line breaks only after an enumeration comma or before the
    // issuer. The last course and the issuer share a box that is shifted left by the bar's width and
    // clipped, as in the workflow preview: the course starts its line after a blank, always hidden,
    // and an issuer moved down starts its line with the bar hidden, so no bar starts or ends a line.
    // Top-aligned, as a clipped inline block would otherwise sit on its bottom edge.
    detail: courseHonors.map((honor, index) => {
      const course = `${honor.title.replace(" 課程優異表現", "")}（${honor.date}）`;
      return index < courseHonors.length - 1 ? (
        <span key={honor.title} className="inline-block whitespace-nowrap">{`${course}、`}</span>
      ) : (
        <span key={honor.title} className="inline-block overflow-hidden align-top">
          <span className="-ml-[1em] block">
            <span className="whitespace-nowrap">
              <span className="inline-block w-[1em]" />
              {course}
            </span>
            <span className="whitespace-nowrap">
              <span className="inline-block w-[1em]">｜</span>
              {honor.issuer}
            </span>
          </span>
        </span>
      );
    }),
    date: "2024–2025",
    note: "成績單／修課紀錄佐證",
    featured: false,
  },
  {
    kind: "Service Award",
    title: "系學會服務獎狀",
    detail: "系學會正式核發，肯定擔任活動組長期間在活動規劃、團隊協作與現場執行上的貢獻",
    date: "2024–2025",
    href: "/student-association#award",
    featured: false,
    id: "student-association",
  },
];

const heroProof: HeroProofItem[] = [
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
    value: `${minutes} 分鐘`,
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

// How I work: a principle per point, backed only by facts stated elsewhere on the site (the
// roles themselves are in Projects and Experience). Each card links to the page that shows them.
const workingTraits = [
  {
    title: "合作風格",
    points: [
      // academic-experiences.ts (projectLeadership), shown on /llama-marketing-system#role
      ["讓進度隨時看得見", "帶領畢業專題時，每週彙整兩次進度報告給指導教授，並安排組員分工。"],
      // /marketing-automation#handover
      ["做到別人接得下去", "實習時撰寫交接文件，整理憑證到期日、token 更新方式與待辦事項，讓同事能接手維運。"],
    ],
    link: { label: "看專題分工", href: "/llama-marketing-system#role" },
  },
  {
    title: "工程思維",
    points: [
      // aboutIntro, and the five stages on /marketing-automation#system
      ["從流程與系統看問題", "把 AI 行銷內容拆成派工、生成、審核、發布與成效回饋五個階段，再以 n8n 串成工作流程。"],
      // /marketing-automation#feedback
      ["改動要有數據支持", "每週分析 GA4 漏斗；通過 Fisher 檢定（BH 校正）且經人工核准的建議，才帶入下一輪生成。"],
    ],
    link: { label: "看數據回饋流程", href: "/marketing-automation#feedback" },
  },
  {
    title: "跨領域溝通",
    points: [
      // /database-design-tutoring
      ["把複雜概念拆成好懂的步驟", "擔任資料庫設計助教，從題目條件拆解到 SQL 語法，帶學生理解查詢邏輯。"],
      // /conference#presentation (CIIE 2025)
      ["讓不同領域的人聽懂 AI 研究", "在中國工業工程學會年會口頭發表 LLaMA 3 行銷文案研究，並現場答詢。"],
    ],
    link: { label: "看發表現場", href: "/conference#presentation" },
  },
];

export default function Home() {
  return (
    // overflow-x: clip, not hidden: hidden makes <main> a scroll container, and the sticky sidebar
    // and About portrait would stick to it (it never scrolls) instead of to the window.
    <main id="portfolio-home" className="relative min-h-screen overflow-x-clip bg-canvas text-ink [overflow-wrap:anywhere]">
      <PageBackdrop theme="emerald" navLine="below-lg" />
      <PageReveal />

      {/* Below lg: a compact bar with the menu, the brand and the résumé. From lg the sidebar holds them. */}
      <nav className="z-nav fixed inset-x-0 top-0 border-b border-line-subtle bg-[var(--bg-nav)] backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-8">
          <MobileMenu items={navItems} />

          <BrandLogo />

          <a href={resumeHref} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm shrink-0">
            Resume
          </a>
        </div>
        <ScrollProgress />
      </nav>
      <ScrollProgress className="z-nav fixed inset-x-0 top-0 hidden lg:block" />
      {/* Where the "skip to content" link in the root layout lands. */}
      <span id="content" tabIndex={-1} />

      {/* From lg: a sticky identity column on the left (35%, 31% from xl) and the sections scrolling
          past it on the right, in the window's own scroll (hash links, Back and the reading line work as
          before). The two sides are 64px apart, the 1px rule in the middle: the right column is about
          780px wide at 1280px and 890px at 1440px. Below lg the same column is the hero, followed by
          the sections. */}
      <div className="relative lg:mx-auto lg:flex lg:max-w-[92rem] lg:px-8 xl:px-12">
        {/* One window tall, its spacing tightened on shorter windows (lg-short:, lg-shorter: in
            app/styles/tokens.css). -ml-3 / pl-3 leave room for the focus rings, which the column's
            own scrolling (only on very short windows) would otherwise clip at its left edge. */}
        <header className="home-sidebar relative isolate pt-16 lg:sticky lg:top-0 lg:-ml-3 lg:flex lg:h-screen lg:w-[calc(35%+0.75rem)] lg:shrink-0 lg:flex-col lg:justify-between lg:gap-6 lg:self-start lg:overflow-y-auto lg:border-r lg:border-white/[0.06] lg:py-12 lg:pl-3 lg:pr-8 xl:w-[calc(31%+0.75rem)] xl:pr-10 lg-short:gap-4 lg-short:py-7 lg-shorter:gap-2 lg-shorter:py-4">
          {/* From lg the glow is centred and smaller, so it fades out before the column's left edge
              (which, unlike the window's, would otherwise show as a faint seam). */}
          <div
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_75%_55%_at_22%_18%,rgb(var(--accent)/0.045),transparent_65%)] lg:bg-[radial-gradient(ellipse_60%_50%_at_45%_20%,rgb(var(--accent)/0.045),transparent_65%)]"
            aria-hidden="true"
          />

          <div className="min-w-0">
            <div className="mb-5 hidden lg:block lg-short:mb-3 lg-shorter:mb-2">
              <BrandLogo />
            </div>

            <div className="hero-intro px-5 pb-10 pt-12 sm:px-6 md:px-8 md:pb-14 md:pt-20 lg:p-0">
              <StatusBadge text="Open to AI Engineer / AI Product Associate" className="lg:text-xs xl:text-sm" />

              <p className="mb-4 mt-6 text-base text-ink-muted md:text-lg lg:mb-3 lg:text-base lg-short:mb-2 lg-short:mt-3.5 lg-shorter:mb-1 lg-shorter:mt-2">
                Hi, I&apos;m <span className="font-medium text-ink">Kevin Huang</span>
              </p>

              {/* White like every heading: emerald is for small cues, and a coloured headline would
                  compete with the amber award figures. The gradient is on an inline span, whose
                  background covers the font's full height, so the tight leading cannot clip the g. */}
              <h1 className="text-[2.45rem] font-semibold leading-[1.06] tracking-tight text-ink min-[360px]:text-[2.6rem] sm:text-5xl md:text-6xl lg:text-5xl xl:text-[3.5rem] lg-shorter:text-4xl xl:lg-shorter:text-[2.75rem]">
                <span className="heading-gradient">AI Engineer</span>
              </h1>

              {/* One source line: a line break in JSX renders as a space, here after the full-width colon. */}
              <p className="mt-6 max-w-2xl text-base leading-[1.8] text-ink-secondary md:text-lg lg:mt-5 lg:text-[15px] lg:leading-7 lg-short:mt-3 lg-short:leading-6 lg-shorter:mt-2 lg-shorter:text-sm lg-shorter:leading-[1.45]">
                {keepTail(`逢甲大學工業工程碩士生（4+1 學碩一貫，${graduation}），結合 LLM 應用與 AI 工作流程自動化：從模型微調與評估，到實際上線運作的自動化系統。`)}
              </p>

              {/* Two actions, side by side from 360px, so About still starts within the first screen on
                  phones: the projects (the bar has the résumé) and Contact. From lg the sidebar has no
                  bar beside it, so the résumé takes the first place. */}
              <div className="mt-8 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center lg:mt-7 lg-short:mt-4 lg-shorter:mt-3">
                <a href="#projects" className="btn btn-primary btn-lg px-3 sm:px-6 lg:hidden">
                  瀏覽精選專案
                </a>
                <a href={resumeHref} target="_blank" rel="noopener noreferrer" className="btn btn-primary hidden px-5 lg:inline-flex">
                  Resume <Arrow kind="external" />
                </a>
                <a href="#contact" className="btn btn-secondary btn-lg px-3 sm:px-6 lg:min-h-11 lg:px-5 lg:text-sm">
                  與我聯繫 <Arrow />
                </a>
              </div>
            </div>
          </div>

          <SideNav items={navItems} />

          <div className="relative hidden lg:block">
            <div className="flex items-center justify-between gap-3 pr-1 xl:pr-2">
              <SidebarSocial
                emailUser={contactEmailUser}
                emailDomain={contactEmailDomain}
                github={githubUrl}
                linkedin={linkedinUrl || undefined}
              />
              <p className="whitespace-nowrap font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">Taichung, Taiwan</p>
            </div>
            <p className="mt-4 text-xs leading-5 text-ink-muted lg-short:mt-2.5 lg-shorter:mt-1.5">© 2026 Kevin Huang | Kai-Chun Huang. All rights reserved.</p>
          </div>
        </header>

        <div className="min-w-0 lg:flex-1 lg:pl-8 lg:pt-6">
          {/* About opens the column. From lg its eyebrow is level with the sidebar's first line, 64px
              from the top: the column's 24px (where a nav click lands any section) and the section's
              own 40px, as everywhere. Shorter windows tighten the sidebar to 40px and 24px, and About's
              top to match. Its portrait is the largest thing in the first screen (the LCP element)
              from 375 × 812 up, so it is preloaded; on shorter phones the hero's text still is. */}
          <section id="about" className={`hero-panel ${sectionClass} lg-short:pt-4 lg-shorter:pt-0`}>
            <SectionHeader
              eyebrow="Background"
              title="About Me"
              className="mb-10"
            />

            <div className="grid items-start gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-10">
              <div className="lg:sticky lg:top-16">
                <figure
                  data-reveal
                  className="group relative h-[24rem] overflow-hidden rounded-2xl border border-line-subtle bg-cell shadow-[var(--shadow-panel)] sm:h-[30rem] lg:h-auto lg:aspect-[4/5]"
                >
                  <Image
                    src={aboutPortrait}
                    alt="Kevin Huang 畢業照"
                    preload
                    sizes="(min-width: 1280px) 240px, (min-width: 1024px) 208px, 100vw"
                    className="h-full w-full object-cover object-[50%_18%] saturate-[0.82] contrast-[1.03] brightness-[0.94] transition-[filter] duration-300 ease-out group-hover:saturate-[0.94] group-hover:brightness-[0.98]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950/45 via-transparent to-zinc-950/15 shadow-[inset_0_0_28px_rgb(9_9_11/0.42)] transition-opacity duration-300 ease-out group-hover:opacity-75"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[var(--bg-canvas)] via-[rgb(9_9_11/0.72)] to-transparent px-5 pb-4 pt-16 lg:px-4">
                    <span className="block text-lg font-semibold tracking-tight text-ink lg:text-base xl:text-lg">Kevin Huang | 黃凱浚</span>
                    <span className="mt-1 block font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-secondary">
                      AI Engineer
                    </span>
                  </figcaption>
                </figure>

                {/* Program, focus and place on a line each, so no separator is left at a line end. In the
                    13rem column (lg to xl) the focus line needs 13px to stay on one line. */}
                <div className="surface-inset mt-3 px-4 py-3 text-sm leading-6">
                  <p className="font-medium text-ink">逢甲大學 4+1 碩士班</p>
                  <p className="mt-0.5 font-mono text-ink-muted lg:max-xl:text-[13px]">NLP · LLM · Automation</p>
                  <p className="font-mono text-ink-muted lg:max-xl:text-[13px]">Taichung, Taiwan</p>
                </div>
              </div>

              <div className="min-w-0">
                <p data-reveal lang="zh-Hant" className="text-phrase max-w-[34em] text-xl font-semibold leading-9 tracking-tight text-ink md:text-2xl md:leading-10">
                  {phrases(aboutIntro.lead)}
                </p>
                <div data-reveal className="mt-5 grid gap-4">
                  {aboutIntro.paragraphs.map((paragraph) => (
                    <p key={paragraph} lang="zh-Hant" className="max-w-[65ch] text-base leading-[1.8] text-ink-secondary">
                      {keepTail(paragraph)}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-12 border-t border-line-subtle pt-10">
              <p className="mb-5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                How I work
              </p>
              {/* Three across on tablets; from lg, in the narrower right column, one card per row with
                  its two points side by side. */}
              <div data-reveal-group className="grid gap-4 md:grid-cols-3 lg:grid-cols-1">
                {workingTraits.map((card) => (
                  <article
                    key={card.title}
                    className="surface-card flex h-full flex-col p-5 md:p-6"
                  >
                    <h3 className="text-lg font-semibold tracking-tight text-ink">{card.title}</h3>
                    <ul className="mt-4 grid gap-3 lg:grid-cols-2 lg:gap-x-6">
                      {card.points.map(([principle, support]) => (
                        <li key={principle} className="flex gap-3 text-sm leading-6 text-ink-secondary">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[rgb(var(--accent))]" aria-hidden="true" />
                          <span>
                            <span className="font-semibold text-ink">{principle}</span>
                            <span className="block">{keepTail(support)}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto pt-4">
                      <div className="border-t border-white/5 pt-3">
                        <Link href={card.link.href} className="link-arrow">
                          {card.link.label} <Arrow kind={arrowFor(card.link.href)} />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* Section rhythm: every section has py-12 / md:py-16, so each boundary is 96px (128px from
              md) whether or not a band edge splits it; only Contact keeps a deeper bottom above the
              footer. From lg it is 80px with a hairline in the middle. */}
          <section id="proof" data-reveal className={`${sectionClass} ${ruledClass}`}>
            <SectionHeader
              eyebrow="Highlights"
              title="Selected Proof"
              id="selected-proof"
              className="mb-8"
            />
            <ProofGrid items={heroProof} />
          </section>

          <div className={bandClass}>
            <section id="projects" className={`${sectionClass} ${ruledClass}`}>
              <ProjectsShowcase />
            </section>
          </div>

          <section id="experience" className={`${sectionClass} ${ruledClass}`}>
            <SectionHeader
              eyebrow="Education · Work"
              title="Experience"
              className="mb-8"
            />

            <h3 className="mb-4 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
              Education
            </h3>
            <ul data-reveal-group className="mb-10 grid gap-4 md:grid-cols-2">
              {education.map((item) => (
                <li
                  key={item.degree}
                  className="surface-card flex h-full flex-col p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-ink-secondary">{item.school}</span>
                    <span className="font-mono text-sm font-medium tabular-nums text-ink-muted">
                      <DateRange value={item.period} />
                    </span>
                  </div>
                  {/* A degree too long for its card breaks at its space: department, then program. */}
                  <p className="mt-3 break-keep text-lg font-semibold leading-snug tracking-tight text-ink">{item.degree}</p>
                  <p className="mt-1.5 text-sm font-medium text-ink">{keepTail(item.detail)}</p>
                  {item.coursework ? (
                    <div className="mt-3">
                      <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
                        Relevant coursework
                      </p>
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {item.coursework.map((course) => (
                          <li
                            key={course}
                            className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-xs leading-5 text-ink-secondary"
                          >
                            {course}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : item.note ? (
                    <p className="mt-1 text-sm leading-6 text-ink-secondary">{keepTail(item.note)}</p>
                  ) : null}
                </li>
              ))}
            </ul>

            <h3 className="mb-4 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
              Honors &amp; awards
            </h3>
            {/* Two to a row from md: the featured honor across the row, the other two beside each other. */}
            <ul data-reveal-group className="grid gap-4 md:grid-cols-2">
              {recognitions.map((item) => {
                const body = (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <span className={`font-mono text-xs font-medium uppercase tracking-[0.16em] ${item.featured ? "text-amber-300" : "text-ink-muted"}`}>
                        {item.kind}
                      </span>
                      <span className="font-mono text-xs font-medium tabular-nums text-ink-muted">
                        <DateRange value={item.date} />
                      </span>
                    </div>
                    <p className="mt-3 text-lg font-semibold leading-snug tracking-tight text-ink">{item.title}</p>
                    <p className="mt-1.5 text-sm leading-6 text-ink-secondary">
                      {typeof item.detail === "string" ? keepTail(item.detail) : item.detail}
                    </p>
                    {item.href ? (
                      <span className="link-arrow mt-auto pt-4">查看 <Arrow /></span>
                    ) : item.note ? (
                      // The line box of .link-arrow (14px on the body's 1.65 line height), so the cards of a row end on one line.
                      <p className="mt-auto pt-4 text-sm leading-[1.65] text-ink-muted">{item.note}</p>
                    ) : null}
                  </>
                );
                const cardClass = `${item.href ? "surface-card-interactive" : "surface-card"} flex h-full flex-col p-5 ${
                  item.featured
                    ? "border-amber-300/35 bg-[linear-gradient(150deg,rgb(251_191_36/0.09),rgb(255_255_255/0.02)_60%)]"
                    : ""
                }`;
                return (
                  <li key={item.title} id={item.id} className={item.featured ? "md:col-span-2" : undefined}>
                    {item.href ? (
                      <Link
                        href={item.href}
                        data-tone={item.featured ? "amber" : undefined}
                        className={`${cardClass} pressable motion-reduce-transform group`}
                      >
                        {body}
                      </Link>
                    ) : (
                      <div data-tone={item.featured ? "amber" : undefined} className={cardClass}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>

            <ExperienceTimeline items={experiences} />
          </section>

          {/* Its own section, as in the sidebar nav (05), with the same rhythm as the others. */}
          <section id="certificates" className={`${sectionClass} ${ruledClass}`}>
            <CertificatesSection />
          </section>

          <div className={bandClass}>
            <section id="skills" data-reveal className={`${sectionClass} ${ruledClass}`}>
              <SkillWorkMatrix />
            </section>
          </div>

          {/* From lg nothing follows Contact (the sidebar has the copyright), so its 96px bottom keeps the
              back-to-top button (24px from the corner, 48px) 24px clear of the panel at the end of the page. */}
          <section id="contact" className={`relative px-5 pb-16 pt-12 sm:px-6 md:px-8 md:pb-24 md:pt-16 lg:px-0 lg:pt-10 ${ruledClass}`}>
            <div
              data-reveal
              className="surface-panel grid grid-cols-[minmax(0,1fr)] items-center gap-10 rounded-2xl bg-[linear-gradient(135deg,rgb(var(--accent)/0.055),var(--bg-surface)_55%)] p-6 md:p-10"
            >
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent))]">
                  <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.6)]" aria-hidden="true" />
                  <span>Contact</span>
                </p>
                <h2 className="heading-gradient mt-3 text-3xl font-semibold leading-tight tracking-tight md:text-4xl">Let&apos;s Connect</h2>
                {/* Phrase by phrase from md (.text-phrase-md); on a phone it fills its lines, its end held
                    together. The role names never break. */}
                <p className="text-phrase-md mt-5 max-w-[65ch] text-base leading-[1.8] text-ink-secondary md:text-lg">
                  <span className="md:inline-block">
                    我正在尋找 <span className="whitespace-nowrap">AI Engineer</span> /{" "}
                    <span className="whitespace-nowrap">AI Product Associate</span> 相關職位，
                  </span>
                  {phrases("也歡迎專題合作與研究交流。如果你對我的作品、研究或技術背景有興趣，", "md:inline-block")}
                  <span className="md:inline-block">{keepTail("歡迎與我聯繫。")}</span>
                </p>
                <p className="mt-5 inline-flex items-center gap-2 text-sm text-ink-muted">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[rgb(var(--accent)/0.85)]" aria-hidden="true" />
                  <span>通常於 24 小時內回覆</span>
                </p>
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
        </div>
      </div>

      <BackToTop />
      <ScrollToHash />

      <SiteFooter items={navItems} className="lg:hidden" />
      {/* PAGE_END_SLACK (lib/ui.ts) above the end of the page: the sidebar nav marks the last section
          from the moment this enters the window (app/use-active-section.ts). */}
      <span data-page-end aria-hidden="true" className="pointer-events-none absolute bottom-6 left-0 h-0 w-px" />
    </main>
  );
}
