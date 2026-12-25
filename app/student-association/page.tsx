import Breadcrumb from "../components/breadcrumb";
import HeroPhoto from "../components/hero-photo";
import SubpageFrame from "../subpage-frame";
import SectionHeader from "../components/section-header";
import StatStrip from "../components/stat-strip";
import TagList from "../components/tag-list";
import { words } from "../components/words";
import ImageLightboxGallery from "../image-lightbox-gallery";
import LightboxImage from "../lightbox-image";

import christmasPartyImage from "../image/christmas-eve-event.jpg";
import cultureFestivalImage from "../image/culture-festival.jpg";
import departmentNightImage from "../image/ie-department-night.jpg";
import studentAssociationAward from "../image/student-association-award.jpg";
import { pageMetadata } from "../site-config";
import type { SectionLink } from "../site-links";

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
    description: words("擔任攤販長：攤位規劃、人員排班與現場管理。"),
    image: cultureFestivalImage,
  },
  {
    title: "耶誕晚會",
    description: words("工作人員：前期準備、場地布置與現場秩序維持。"),
    image: christmasPartyImage,
  },
  {
    title: "工工之夜",
    description: words("工作人員：現場流程執行與人員協調。"),
    image: departmentNightImage,
  },
];

const associationNavItems: SectionLink[] = [
  { label: "Overview", href: "#overview" },
  { label: "Led", href: "#led" },
  { label: "Photos", href: "#photos" },
  { label: "Award", href: "#award" },
];

export const metadata = pageMetadata("/student-association", "系學會活動組長", "工業工程與系統管理學系系學會活動組長（2024–2025）：擔任抽直屬、聖誕傳情副召與文化季攤販長，並參與運動週、耶誕晚會、工工之夜，獲系學會服務獎狀。");

export default function StudentAssociationPage() {
  return (
    <SubpageFrame path="/student-association" items={associationNavItems} theme="amber">
      <section id="overview" className="pb-14 md:pb-20">
        <Breadcrumb path="/student-association" className="mb-6" />

        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="eyebrow">Student Association · Leadership</p>
              <span className="mono-label pill pill-gold">
                2024–2025
              </span>
            </div>
            <h1 className="page-title mt-4">系學會活動組長</h1>
            <p className="mt-2 text-lg font-semibold text-amber-200">{words("逢甲大學工業工程與系統管理學系系學會")}</p>
            <p className="mt-5 text-base leading-[1.8] text-ink-secondary">
              {words("大三起加入系學會擔任活動組長，從活動企劃、表單與流程設計到當天的人員調度與突發狀況處理，在有限時間內把活動從規劃帶到落地。")}
            </p>
            <StatStrip items={stats} className="mt-8" />
          </div>

          <HeroPhoto image={cultureFestivalImage} alt="捌零重逢文化季活動照片" amber>
            捌零重逢文化季 · 擔任攤販長
          </HeroPhoto>
        </div>
      </section>

      <section id="led" className="section-divider py-14 md:py-16">
        <SectionHeader eyebrow="Events I led" title="擔任負責人的活動" />
        <ol data-reveal-group className="mt-8 grid gap-4 md:grid-cols-3">
          {ledEvents.map((event) => (
            <li key={event.title} className="surface-card flex flex-col p-5 md:p-6">
              <span className="pill pill-gold px-3 py-1 text-sm font-semibold">
                {event.role}
              </span>
              <h3 className="card-title mt-4 text-xl leading-snug">{words(event.title)}</h3>
              <p className="mt-0.5 text-sm font-semibold text-amber-200">{event.subtitle}</p>
              <p className="mt-3 text-sm leading-[1.75] text-ink-secondary">{words(event.description)}</p>
              <TagList items={event.skills} className="mt-auto pt-5" />
            </li>
          ))}
        </ol>
        <div
          data-reveal
          className="surface-panel mt-4 flex flex-col gap-3 p-5 md:flex-row md:items-center md:gap-6"
        >
          <p className="mono-label shrink-0">Also on staff</p>
          <TagList items={supportedEvents} accent />
          <p className="text-sm leading-6 text-ink-secondary md:ml-auto md:text-right">
            {words("前期準備、場地布置、流程執行與秩序維持")}
          </p>
        </div>
      </section>

      <section id="photos" className="section-divider py-14 md:py-16">
        <SectionHeader eyebrow="On site" title="活動現場紀錄" />
        <div data-reveal className="mt-8">
          <ImageLightboxGallery
            items={photos}
            actionLabel="放大照片"
            className="gap-5 md:grid-cols-3"
            photoSizes="(min-width: 1152px) 360px, (min-width: 768px) 33vw, calc(100vw - 42px)"
            titleClassName="card-title md:text-xl"
            amber
          />
        </div>
      </section>

      <section id="award" className="section-divider py-14 md:py-16">
        <SectionHeader eyebrow="Official proof" title="系學會服務獎狀" />
        <div
          data-reveal
          className="surface-panel mt-8 grid overflow-hidden md:grid-cols-[20rem_minmax(0,1fr)]"
        >
          <div className="paper-mat flex items-center justify-center border-b border-line-subtle md:border-b-0 md:border-r">
            <div className="w-full max-w-[340px] shadow-[0_8px_24px_rgb(0_0_0/0.32)]">
              <LightboxImage
                image={studentAssociationAward}
                alt="系學會服務獎狀"
                look="paper"
                rounded="rounded-md"
                sizes="(min-width: 768px) 280px, (min-width: 414px) 340px, calc(100vw - 74px)"
              />
            </div>
          </div>
          <div className="flex min-w-0 flex-col justify-center p-5 md:p-7">
            <p className="mono-label text-amber-200">Certificate · 2024–2025</p>
            <h3 className="card-title mt-2 text-xl">系學會活動組長 服務獎狀</h3>
            <p className="mt-3 text-[15px] leading-[1.75] text-ink-secondary">
              {words("系學會正式核發的服務獎狀，肯定擔任活動組長期間在活動規劃、團隊協作與現場執行上的貢獻。")}
            </p>
            <p className="mt-4 text-sm text-ink-muted">點獎狀可放大檢視。</p>
          </div>
        </div>
      </section>
    </SubpageFrame>
  );
}
