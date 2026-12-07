import Breadcrumb from "../components/breadcrumb";
import PageBackdrop from "../components/page-backdrop";
import SectionHeader from "../components/section-header";
import StatStrip from "../components/stat-strip";
import TagList from "../components/tag-list";
import ImageLightboxGallery from "../image-lightbox-gallery";
import LightboxImage from "../lightbox-image";
import PageReveal from "../page-reveal";
import SubpageFooter from "../subpage-footer";
import SubpageNav from "../subpage-nav";

import christmasPartyImage from "../image/christmas-eve-event.jpg";
import cultureFestivalImage from "../image/culture-festival.jpg";
import departmentNightImage from "../image/ie-department-night.jpg";
import studentAssociationAward from "../image/student-association-award.png";
import { pageMetadata } from "../site-config";

// Source: autobiography (2026-03), 社團活動經歷.

const ledEvents = [
  {
    role: "副召",
    title: "工佔你的直屬心",
    subtitle: "抽直屬",
    description: "規劃整體活動流程與細節，設計報名表單並統整報名資料；活動當日協調現場流程與工作人員分工。",
    skills: ["流程規劃", "表單設計", "現場協調"],
  },
  {
    role: "副召",
    title: "工下你心頭的莓好滋味",
    subtitle: "聖誕傳情",
    description: "參與活動企劃討論，規劃禮物傳遞流程，負責前期準備、現場管理與工作人員分工。",
    skills: ["活動企劃", "流程設計", "現場管理"],
  },
  {
    role: "攤販長",
    title: "捌零重逢",
    subtitle: "文化季",
    description: "負責攤位整體規劃與管理，安排各攤位值班人員、討論攤位配置，並處理活動現場突發狀況。",
    skills: ["攤位規劃", "人員排班", "突發處理"],
  },
];

const supportedEvents = ["運動週", "耶誕晚會", "工工之夜"];

const stats = [
  { value: "3", label: "場活動擔任負責人", highlight: true },
  { value: "6", label: "場系上活動參與" },
  { value: "1", label: "張服務獎狀" },
];

const photos = [
  {
    title: "捌零重逢文化季",
    description: "擔任攤販長：攤位規劃、人員排班與現場管理。",
    image: cultureFestivalImage,
  },
  {
    title: "耶誕晚會",
    description: "工作人員：前期準備、場地布置與現場秩序維持。",
    image: christmasPartyImage,
  },
  {
    title: "工工之夜",
    description: "工作人員：現場流程執行與人員協調。",
    image: departmentNightImage,
  },
];

const associationNavItems = [
  { label: "Overview", href: "#overview" },
  { label: "Led", href: "#led" },
  { label: "Photos", href: "#photos" },
  { label: "Award", href: "#award" },
];

export const metadata = pageMetadata("/student-association", "系學會活動組長", "工業工程與系統管理學系系學會活動組長（2024–2025）：擔任抽直屬、聖誕傳情副召與文化季攤販長，並參與運動週、耶誕晚會、工工之夜，獲系學會服務獎狀。");

export default function StudentAssociationPage() {
  return (
    <main className="theme-amber relative min-h-screen overflow-x-hidden bg-[#0a0806] text-white [overflow-wrap:anywhere]">
      <PageBackdrop theme="amber" />
      <PageReveal />
      <SubpageNav
        items={associationNavItems}
        backHref="/#student-association"
        backLabel="Experience"
        barClassName="border-amber-200/10 bg-[#0a0806]/90"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-16 pt-28 md:pt-32">
        <section id="overview" className="pb-14 md:pb-20">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Experience", href: "/#experience" },
              { label: "系學會活動組長" },
            ]}
            className="mb-6"
          />

          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
            <div className="hero-intro min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="inline-flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[rgb(var(--accent))]">
                  <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.6)]" aria-hidden="true" />
                  <span>Student Association · Leadership</span>
                </p>
                <span className="rounded-lg border border-amber-300/35 bg-amber-300/[0.08] px-2.5 py-0.5 font-mono text-xs font-bold tracking-[0.06em] text-amber-100">
                  2024–2025
                </span>
              </div>
              <h1 className="mt-4 text-3xl font-black leading-tight tracking-[-0.025em] md:text-5xl">系學會活動組長</h1>
              <p className="mt-2 text-lg font-semibold text-amber-100">逢甲大學工業工程與系統管理學系系學會</p>
              <p className="mt-5 text-base leading-8 text-slate-300">
                大三起加入系學會擔任活動組長，從活動企劃、表單與流程設計到當天的人員調度與突發狀況處理，
                在有限時間內把活動從規劃帶到落地。
              </p>
              <StatStrip items={stats} columns={3} className="mt-8" />
            </div>

            <figure className="hero-panel surface-panel relative overflow-hidden rounded-2xl border-amber-200/20">
              <LightboxImage
                src={cultureFestivalImage}
                alt="捌零重逢文化季活動照片"
                priority
                surface="dark"
                roundedClassName="rounded-2xl"
                sizes="(min-width: 1024px) 540px, 100vw"
                className="aspect-[4/3] h-auto w-full object-cover transition duration-300 group-hover:scale-[1.02]"
              />
              <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 rounded-b-2xl bg-gradient-to-t from-[#0a0806]/95 via-[#0a0806]/60 to-transparent px-5 pb-3.5 pt-12 text-sm font-semibold text-slate-100">
                捌零重逢文化季 · 擔任攤販長
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="led" className="border-t border-amber-200/10 py-14 md:py-16">
          <SectionHeader eyebrow="Events I led" title="擔任負責人的活動" />
          <ol data-reveal-group className="mt-8 grid gap-4 md:grid-cols-3">
            {ledEvents.map((event) => (
              <li key={event.title} className="surface-card flex flex-col rounded-2xl p-5 md:p-6">
                <span className="w-fit rounded-lg border border-amber-300/40 bg-amber-300/[0.1] px-3 py-1 text-sm font-bold text-amber-200">
                  {event.role}
                </span>
                <h3 className="mt-4 text-xl font-bold leading-snug text-white">{event.title}</h3>
                <p className="mt-0.5 text-sm font-semibold text-amber-100/80">{event.subtitle}</p>
                <p className="mt-3 text-sm leading-7 text-slate-300">{event.description}</p>
                <TagList items={event.skills} className="mt-auto pt-5" />
              </li>
            ))}
          </ol>
          <div
            data-reveal
            className="surface-panel mt-4 flex flex-col gap-3 rounded-2xl p-5 md:flex-row md:items-center md:gap-6"
          >
            <p className="shrink-0 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Also on staff
            </p>
            <TagList items={supportedEvents} variant="accent" />
            <p className="text-sm leading-6 text-slate-400 md:ml-auto md:text-right">
              前期準備、場地布置、流程執行與秩序維持
            </p>
          </div>
        </section>

        <section id="photos" className="border-t border-amber-200/10 py-14 md:py-16">
          <SectionHeader eyebrow="On site" title="活動現場紀錄" />
          <div data-reveal className="mt-8">
            <ImageLightboxGallery
              items={photos}
              actionLabel="放大照片"
              gridClassName="grid gap-5 md:grid-cols-3"
              imageClassName="aspect-[4/3] w-full object-cover object-center transition duration-300 group-hover:scale-[1.02]"
              imageWrapperClassName="w-full overflow-hidden border-b border-amber-100/10"
              imageSizes="(min-width: 768px) 33vw, 100vw"
              showDescription
              showTitle
              variant="amber"
            />
          </div>
        </section>

        <section id="award" className="border-t border-amber-200/10 py-14 md:py-16">
          <SectionHeader eyebrow="Official proof" title="系學會服務獎狀" />
          <div
            data-reveal
            className="surface-panel mt-8 grid overflow-hidden rounded-2xl md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
          >
            <div className="flex items-center justify-center border-b border-amber-200/10 bg-[#080604]/80 p-5 md:border-b-0 md:border-r md:p-7">
              <div className="w-full max-w-[340px] shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
                <LightboxImage
                  src={studentAssociationAward}
                  alt="系學會服務獎狀"
                  surface="paper"
                  roundedClassName="rounded-xl"
                  className="h-auto w-full object-contain"
                  sizes="(min-width: 768px) 340px, calc(100vw - 88px)"
                />
              </div>
            </div>
            <div className="flex min-w-0 flex-col justify-center p-5 md:p-7">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-amber-200/90">
                Certificate · 2024–2025
              </p>
              <h3 className="mt-2 text-xl font-bold text-white">系學會活動組長 服務獎狀</h3>
              <p className="mt-3 text-[15px] leading-7 text-slate-300">
                系學會正式核發的服務獎狀，肯定擔任活動組長期間在活動規劃、團隊協作與現場執行上的貢獻。
              </p>
              <p className="mt-4 text-sm text-slate-400">點獎狀可放大檢視。</p>
            </div>
          </div>
        </section>

        <SubpageFooter next={["honor", "tutoring"]} />
      </div>
    </main>
  );
}
