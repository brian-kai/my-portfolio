import { minutes } from "../project-facts";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import Arrow, { arrowFor } from "../arrow-icon";
import { honorMonth, courseHonors, education, honorSharing, workflowInternship } from "../resume-highlights";
import { contactEmailDomain, contactEmailUser, copyright, githubUrl, linkedinUrl, pageMetadata, resumeHref, siteDescription, siteTitle } from "../site-config";
import { aboutIntro, heroIntro, navItems, place, workingTraits } from "../home-content";
import { homeLayout as layout } from "../home-layout";

import BackToTop from "../back-to-top";
import CertificatesSection from "../certificates-section";
import DateRange from "../components/date-range";
import PageBackdrop from "../components/page-backdrop";
import ProofGrid, { type HeroProofItem } from "../components/proof-grid";
import ScrollToHash from "../components/scroll-to-hash";
import SectionHeader from "../components/section-header";
import StatusBadge from "../components/status-badge";
import { phrases, words } from "../components/words";
import ContactLinks from "../contact-links";
import ExperienceTimeline, { type ExperienceItemData } from "../experience-timeline";
import MobileMenu from "../mobile-menu";
import PageReveal from "../page-reveal";
import ProjectsShowcase from "../projects-showcase";
import ResumeButton from "../resume-button";
import ScrollProgress from "../scroll-progress";
import SideNav from "../side-nav";
import SidebarSocial from "../sidebar-social";
import BrandLogo from "@/components/BrandLogo";
import SiteFooter from "../site-footer";
import { matrixTexts } from "../skill-work-data";
import SkillWorkMatrix from "../skill-work-matrix";

import aboutPortrait from "../image/honor-student-portrait.jpg";

export const metadata = pageMetadata("/", siteTitle, siteDescription);

const ruledClass = "lg:border-t lg:border-white/[0.06]";
const bandClass = "border-y border-line-subtle bg-subtle lg:border-y-0 lg:bg-transparent";

// Newest first; the internship leads the two entries that ended in 2026.09.
const experiences: ExperienceItemData[] = [
  {
    period: workflowInternship.period,
    kind: "Work",
    title: workflowInternship.title,
    org: "ZOUSTEC Technologies Co., Ltd.",
    description: words(workflowInternship.description),
    href: workflowInternship.href,
    action: workflowInternship.action,
    featured: true,
  },
  {
    period: honorSharing.period,
    kind: "Speaking",
    title: honorSharing.title,
    heading: words(honorSharing.title),
    org: "逢甲大學",
    description: words(honorSharing.description),
    href: honorSharing.href,
    action: honorSharing.action,
  },
  {
    period: "2025.09–2026.01",
    kind: "Teaching",
    title: "決策與數據分析 課程助教",
    org: "逢甲大學工業工程與系統管理學系",
    term: "114-1 學期",
    description: words("指導學生以 R 進行資料前處理、探索性分析、模型建構與評估，並協助作業討論與學生問題釐清。"),
  },
  {
    period: "2025.08–2026.08",
    kind: "Research",
    title: "國科會研究計畫助理",
    org: words("逢甲大學｜以 LLaMA 3 模型與 Myers 演算法進行程式碼版本差異註解生成模式"),
    description: words(
      "整合 Myers Diff 演算法、深度學習分類與 LLaMA 3，建立自動化程式碼變更註解流程，支援程式碼審查與軟體維護；以 Python 處理 GitHub 程式碼變更資料，包含修改前後程式碼擷取、diff 區塊辨識與模型訓練資料集整理。並協助研究資料彙整、研究經費報帳與核銷，累積研究行政與協調經驗。",
    ),
  },
  {
    period: "2025.02–2026.06",
    kind: "Teaching",
    title: "資料庫設計 課程助教",
    org: "逢甲大學工業工程與系統管理學系",
    term: "113-2、114-2 學期",
    description: words("協助課程教學、夜間輔導、作業討論與學生問題釐清，內容涵蓋關聯式綱要設計、SQL 查詢、正規化與資料庫管理。"),
    href: "/database-design-tutoring",
    action: "看照片",
  },
  {
    period: "2024.08–2025.07",
    kind: "Club",
    title: "系學會活動組長",
    org: "逢甲大學工業工程與系統管理學系系學會",
    term: "113 學年度",
    description: words(
      "擔任抽直屬、聖誕傳情副召與文化季攤販長，負責活動企劃、表單與流程設計、攤位規劃及人員排班，並協辦運動週、耶誕晚會與工工之夜等系上活動。",
    ),
    href: "/student-association",
    action: "看社團紀錄",
  },
  {
    period: "2024.07–2025.07",
    kind: "Teaching",
    title: "國中補習班理化助教",
    org: words("臺中市私立佳華文理補習班-中科旗艦校"),
    description: words("協助課堂進行、學生課業輔導與理化概念說明，培養將複雜概念拆解並清楚表達的能力。"),
  },
];

// Awards only; leadership roles live in the timeline. The service award carries the
// #student-association anchor that the /student-association page links back to.
const recognitions: {
  kind: string;
  title: string;
  /** Text breaks between words (words()); a node sets its own line breaks. */
  detail: string | ReactNode;
  date: string;
  href?: string;
  /** For an award with no page: a static label where the linked cards show 查看. */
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

export default function Home() {
  return (
    <main id="portfolio-home" className={`${layout.main} min-h-screen`}>
      <PageBackdrop theme="emerald" navLine="below-lg" />
      <PageReveal />

      {/* Below lg: a compact bar with the menu, the brand and the résumé. From lg the sidebar holds them. */}
      <nav className={layout.bar}>
        <div className={layout.barRow}>
          <MobileMenu items={navItems} />

          <BrandLogo />

          <ResumeButton className={`btn-primary ${layout.barResume}`} />
        </div>
        <ScrollProgress />
      </nav>
      <ScrollProgress className="z-nav fixed inset-x-0 top-0 hidden lg:block" />
      {/* Where the "skip to content" link in the root layout lands. */}
      <span id="content" tabIndex={-1} />

      <div className={layout.split}>
        <header className={`home-sidebar ${layout.sidebar}`}>
          <div className={layout.glow} aria-hidden="true" />

          <div className="min-w-0">
            <div className={layout.brand}>
              <BrandLogo />
            </div>

            <div className={`hero-intro ${layout.hero}`}>
              <StatusBadge text={heroIntro.status} className={layout.status} />

              <p className={layout.greeting}>
                Hi, I&apos;m <span className="font-medium text-ink">Kevin Huang</span>
              </p>

              {/* White like every heading: emerald is for small cues, and a coloured headline would
                  compete with the amber award figures. The gradient is on an inline span, whose
                  background covers the font's full height, so the tight leading cannot clip the g. */}
              <h1 className={layout.headline}>
                <span className="heading-gradient">{heroIntro.headline}</span>
              </h1>

              <p className={layout.intro}>{words(heroIntro.text)}</p>

              {/* The projects (the bar has the résumé) and Contact. From lg the sidebar has no bar beside
                  it, so the résumé takes the first place. */}
              <div className={layout.actions}>
                <a href="#projects" className={`btn btn-primary ${layout.projectsAction}`}>
                  {heroIntro.projects}
                </a>
                <ResumeButton className={`btn-primary ${layout.resumeAction}`} />
                <a href="#contact" className={`btn btn-secondary ${layout.contactAction}`}>
                  {heroIntro.contact} <Arrow />
                </a>
              </div>
            </div>
          </div>

          <SideNav items={navItems} />

          <div className={layout.sidebarEnd}>
            <div className={layout.sidebarEndRow}>
              <SidebarSocial
                emailUser={contactEmailUser}
                emailDomain={contactEmailDomain}
                github={githubUrl}
                linkedin={linkedinUrl || undefined}
              />
              <p className={layout.place}>{place}</p>
            </div>
            <p className={layout.copyright}>{copyright}</p>
          </div>
        </header>

        <div className={layout.column}>
          {/* Its portrait is the largest thing in the first screen (the LCP element) from 375 × 812 up,
              so it is preloaded; on shorter phones the hero's text still is. */}
          <section id="about" className={`${layout.section} ${layout.about}`}>
            <SectionHeader
              eyebrow={aboutIntro.eyebrow}
              title={aboutIntro.title}
              className="mb-10"
            />

            <div className={layout.aboutGrid}>
              <div className="lg:sticky lg:top-16">
                <figure
                  data-reveal
                  className={`group ${layout.portrait} shadow-[var(--shadow-panel)]`}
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

                <div className={layout.facts}>
                  <p className={layout.program}>{aboutIntro.facts.program}</p>
                  <p className={layout.focus}>{aboutIntro.facts.focus}</p>
                  <p className={layout.factsPlace}>{place}</p>
                </div>
              </div>

              <div className="min-w-0">
                <p data-reveal lang="zh-Hant" className={layout.lead}>
                  {phrases(aboutIntro.lead)}
                </p>
                <div data-reveal className={layout.paragraphs}>
                  {aboutIntro.paragraphs.map((paragraph) => (
                    <p key={paragraph} lang="zh-Hant" className={layout.paragraph}>
                      {words(paragraph)}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            <div className={layout.work}>
              <p className={layout.workLabel}>How I work</p>
              <div data-reveal-group className={layout.workCards}>
                {workingTraits.map((card) => (
                  <article key={card.title} className={layout.workCard}>
                    <h3 className={layout.workTitle}>{card.title}</h3>
                    <ul className={layout.workPoints}>
                      {card.points.map(([principle, support]) => (
                        <li key={principle} className={layout.workPoint}>
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[rgb(var(--accent))]" aria-hidden="true" />
                          <span>
                            <span className="font-semibold text-ink">{words(principle)}</span>
                            <span className="block">{words(support)}</span>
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
          <section id="proof" data-reveal className={`${layout.section} ${ruledClass}`}>
            <SectionHeader
              eyebrow="Highlights"
              title="Selected Proof"
              id="selected-proof"
              className="mb-8"
            />
            <ProofGrid items={heroProof} />
          </section>

          <div className={bandClass}>
            <section id="projects" className={`${layout.section} ${ruledClass}`}>
              <ProjectsShowcase />
            </section>
          </div>

          <section id="experience" className={`${layout.section} ${ruledClass}`}>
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
                  <p className="mt-1.5 text-sm font-medium text-ink">{words(item.detail)}</p>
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
                    <p className="mt-1 text-sm leading-6 text-ink-secondary">{words(item.note)}</p>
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
                      {typeof item.detail === "string" ? words(item.detail) : item.detail}
                    </p>
                    {item.href ? (
                      <span className="link-arrow mt-auto pt-4">查看 <Arrow /></span>
                    ) : item.note ? (
                      // A quiet label, as tall as the line of .link-arrow (14px on the body's 1.65 line height), so
                      // the cards of a row end on one line.
                      <p className="mt-auto flex pt-4 text-sm">
                        <span className="inline-flex h-[1.65em] items-center rounded-md border border-line-subtle bg-white/[0.035] px-2 leading-none text-ink-muted">
                          {item.note}
                        </span>
                      </p>
                    ) : null}
                  </>
                );
                // A card that opens a page is raised and lifts on hover; one that only states a fact is set into the
                // page and stays as it is.
                const cardClass = `${item.href ? "surface-card-interactive" : "surface-inset rounded-[var(--radius-card)]"} flex h-full flex-col p-5 ${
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
          <section id="certificates" className={`${layout.section} ${ruledClass}`}>
            <CertificatesSection />
          </section>

          <div className={bandClass}>
            <section id="skills" data-reveal className={`${layout.section} ${ruledClass}`}>
              <SkillWorkMatrix wrapped={Object.fromEntries(matrixTexts.map((text) => [text, words(text)]))} />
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
                {/* Phrase by phrase from md (.text-phrase-md); on a phone it fills its lines. The role
                    names never break. */}
                <p className="text-phrase-md mt-5 max-w-[65ch] text-base leading-[1.8] text-ink-secondary md:text-lg">
                  {phrases(
                    "我正在尋找 AI Engineer / AI Product Associate 相關職位，也歡迎專題合作與研究交流。如果你對我的作品、研究或技術背景有興趣，歡迎與我聯繫。",
                    "md:inline-block",
                  )}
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
