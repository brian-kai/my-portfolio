import { minutes } from "./project-facts";
import Image from "next/image";
import Link from "next/link";
import Arrow, { arrowFor } from "./arrow-icon";
import { container } from "./home-layout";
import { graduation, honorMonth, courseHonors, education, honorSharing, workflowInternship } from "./resume-highlights";
import { contactEmailDomain, contactEmailUser, githubUrl, linkedinUrl, pageMetadata, resumeHref, siteDescription, siteTitle } from "./site-config";

import ActiveSectionNav from "./active-section-nav";
import BackToTop from "./back-to-top";
import CertificatesSection from "./certificates-section";
import DateRange from "./components/date-range";
import PageBackdrop from "./components/page-backdrop";
import ProofGrid, { type HeroProofItem } from "./components/proof-grid";
import ScrollToHash from "./components/scroll-to-hash";
import SectionHeader from "./components/section-header";
import StatusBadge from "./components/status-badge";
import ContactLinks from "./contact-links";
import ExperienceTimeline, { type ExperienceItemData } from "./experience-timeline";
import MobileMenu from "./mobile-menu";
import PageReveal from "./page-reveal";
import ProjectsShowcase from "./projects-showcase";
import ScrollProgress from "./scroll-progress";
import SiteBrand from "./site-brand";
import SiteFooter from "./site-footer";
import SkillWorkMatrix from "./skill-work-matrix";

import aboutPortrait from "./image/honor-student-portrait.jpg";

export const metadata = pageMetadata("/", siteTitle, siteDescription);

const navItems = [
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Skills", href: "#skills" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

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
  detail: string;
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
    detail: `${courseHonors
      .map((honor) => `${honor.title.replace(" 課程優異表現", "")}（${honor.date}）`)
      .join("、")}｜${courseHonors[0].issuer}`,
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
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_22%_18%,rgb(var(--accent)/0.045),transparent_65%)]"
          aria-hidden="true"
        />

        {/* Fixed paddings rather than a viewport-height minimum, so the proof panel is followed by
            the Projects header after the same ~130px on every desktop screen (~100px on phones).
            #projects still starts far below the reading line (lib/ui.ts), so on the hero no
            section is highlighted. */}
        <div className={`relative ${container} grid items-center gap-10 px-5 pb-10 pt-12 sm:px-6 md:px-8 md:pb-14 md:pt-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(24rem,0.9fr)] lg:pt-32 xl:grid-cols-[minmax(0,1.1fr)_minmax(28rem,0.9fr)] xl:gap-14`}>
          <div className="hero-intro max-w-3xl">
            <p className="mb-4 text-base text-ink-muted md:text-lg">
              Hi, I&apos;m <span className="font-medium text-ink">Kevin Huang</span>
            </p>

            {/* White like every heading: emerald is for small cues, and a coloured headline would
                compete with the amber award figures. The gradient is on an inline span, whose
                background covers the font's full height, so the tight leading cannot clip the g. */}
            <h1 className="text-[2.45rem] font-semibold leading-[1.06] tracking-tight text-ink min-[360px]:text-[2.6rem] sm:text-5xl md:text-6xl xl:text-[4.25rem]">
              <span className="heading-gradient">AI Engineer</span>
            </h1>

            {/* One source line: a line break in JSX renders as a space, here after the full-width colon. */}
            <p className="mt-6 max-w-2xl text-base leading-[1.8] text-ink-secondary md:text-lg">
              {`逢甲大學工業工程碩士生（4+1 學碩一貫，${graduation}），結合 LLM 應用與 AI 工作流程自動化：從模型微調與評估，到實際上線運作的自動化系統。`}
            </p>

            <StatusBadge text="Open to AI Engineer / AI Product Associate" className="mt-6" />

            {/* Two actions, side by side from 360px, so the top of the proof panel stays within the
                first screen on phones. The résumé is in the nav, Contact and the footer. */}
            <div className="mt-8 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center">
              <a href="#projects" className="btn btn-primary btn-lg px-3 sm:px-6">
                瀏覽精選專案
              </a>
              <a href="#contact" className="btn btn-secondary btn-lg px-3 sm:px-6">
                與我聯繫 <Arrow />
              </a>
            </div>
          </div>

          <ProofGrid items={heroProof} />
        </div>
      </section>

      {/* Section rhythm: every section below the hero has py-12 / md:py-16, so each boundary is 96px
          (128px from md) whether or not a band edge splits it; only Contact keeps a deeper bottom above the footer. */}
      <div className="border-y border-line-subtle bg-subtle">
        <section id="projects" className={`relative ${container} px-5 py-12 sm:px-6 md:px-8 md:py-16`}>
          <ProjectsShowcase />
        </section>
      </div>

      <section id="experience" className={`relative ${container} px-5 py-12 sm:px-6 md:px-8 md:py-16`}>
        <SectionHeader
          eyebrow="Education · Work · Certificates"
          title="Experience"
          className="mb-10"
        />

        <h3 className="mb-4 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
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
                <span className="font-mono text-sm font-medium tabular-nums text-ink-muted">
                  <DateRange value={item.period} />
                </span>
              </div>
              <p className="mt-3 text-lg font-semibold leading-snug tracking-tight text-ink">{item.degree}</p>
              <p className="mt-1.5 text-sm font-medium text-ink">{item.detail}</p>
              <p className="mt-1 text-sm leading-6 text-ink-secondary">{item.note}</p>
            </li>
          ))}
        </ul>

        <h3 className="mb-4 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
          Honors &amp; awards
        </h3>
        <ul data-reveal-group className="grid gap-4 md:grid-cols-3">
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
                <p className="mt-1.5 text-sm leading-6 text-ink-secondary">{item.detail}</p>
                {item.href ? (
                  <span className="link-arrow mt-auto pt-4">查看 <Arrow /></span>
                ) : item.note ? (
                  // The line box of .link-arrow (14px on the body's 1.65 line height), so the three cards end on one line.
                  <p className="mt-auto pt-4 text-sm leading-[1.65] text-ink-muted">{item.note}</p>
                ) : null}
              </>
            );
            const cardClass = `${item.href ? "surface-card-interactive" : "surface-card"} flex h-full flex-col p-5 md:p-6 ${
              item.featured
                ? "border-amber-300/35 bg-[linear-gradient(150deg,rgb(251_191_36/0.09),rgb(255_255_255/0.02)_60%)]"
                : ""
            }`;
            return (
              <li key={item.title} id={item.id}>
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

        <div id="certificates" className="mt-14">
          <CertificatesSection />
        </div>
      </section>

      <div className="border-y border-line-subtle bg-subtle">
        <section id="skills" data-reveal className={`relative ${container} px-5 py-12 sm:px-6 md:px-8 md:py-16`}>
          <SkillWorkMatrix />
        </section>
      </div>

      <section id="about" className={`relative ${container} px-5 py-12 sm:px-6 md:px-8 md:py-16`}>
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
                <span className="block text-lg font-semibold tracking-tight text-ink">Kevin Huang | 黃凱浚</span>
                <span className="mt-1 block font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-secondary">
                  AI Engineer
                </span>
              </figcaption>
            </figure>

            <div className="surface-inset mt-3 px-4 py-3 text-sm leading-6">
              <p className="font-medium text-ink">逢甲大學 4+1 碩士班</p>
              <p className="mt-0.5 font-mono text-ink-muted">NLP · LLM · Automation · Taichung, Taiwan</p>
            </div>
          </div>

          <div className="min-w-0">
            <p data-reveal lang="zh-Hant" className="max-w-[34em] text-xl font-semibold leading-9 tracking-tight text-ink md:text-2xl md:leading-10">
              {aboutIntro.lead}
            </p>
            <div data-reveal className="mt-5 grid gap-4">
              {aboutIntro.paragraphs.map((paragraph) => (
                <p key={paragraph} lang="zh-Hant" className="max-w-[44em] text-base leading-[1.8] text-ink-secondary">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-line-subtle pt-10">
          <p className="mb-5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
            How I work
          </p>
          <div data-reveal-group className="grid gap-4 md:grid-cols-3">
            {workingTraits.map((card) => (
              <article
                key={card.title}
                className="surface-card flex h-full flex-col p-5 md:p-6"
              >
                <h3 className="text-lg font-semibold tracking-tight text-ink">{card.title}</h3>
                <ul className="mt-4 grid gap-3">
                  {card.points.map(([principle, support]) => (
                    <li key={principle} className="flex gap-3 text-sm leading-6 text-ink-secondary">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[rgb(var(--accent))]" aria-hidden="true" />
                      <span>
                        <span className="font-semibold text-ink">{principle}</span>
                        <span className="block">{support}</span>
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

      <section id="contact" className={`relative ${container} px-5 pb-16 pt-12 sm:px-6 md:px-8 md:pb-24 md:pt-16`}>
        <div
          data-reveal
          className="surface-panel grid grid-cols-[minmax(0,1fr)] items-center gap-10 rounded-2xl bg-[linear-gradient(135deg,rgb(var(--accent)/0.055),var(--bg-surface)_55%)] p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:gap-14"
        >
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent))]">
              <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.6)]" aria-hidden="true" />
              <span>Contact</span>
            </p>
            <h2 className="heading-gradient mt-3 text-3xl font-semibold leading-tight tracking-tight md:text-4xl">Let&apos;s Connect</h2>
            <p className="mt-5 max-w-xl text-base leading-[1.8] text-ink-secondary md:text-lg">
              我正在尋找 AI Engineer / AI Product Associate 相關職位，也歡迎專題合作與研究交流。如果你對我的作品、研究或技術背景有興趣，歡迎與我聯繫。
            </p>
            <StatusBadge text="Open to AI Engineer / AI Product Associate" className="mt-6" />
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
      <ScrollToHash />

      <SiteFooter items={navItems} />
    </main>
  );
}
