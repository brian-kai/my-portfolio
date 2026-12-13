import { generation } from "../project-facts";
import type { StaticImageData } from "next/image";
import SubpageFrame from "../subpage-frame";
import Link from "next/link";
import Arrow from "../arrow-icon";
import Breadcrumb from "../components/breadcrumb";
import SectionHeader from "../components/section-header";
import StatStrip, { type StatStripItem } from "../components/stat-strip";
import ImageLightboxGallery from "../image-lightbox-gallery";
import { awardTitle, llamaAwards, medalTones, type LlamaAward } from "../llama-awards";
import presentationPhotoOne from "../image/67C8471D-8089-417B-B3A5-A69F0B04C706.jpg";
import presentationPhotoTwo from "../image/B1EE1CB0-4CD0-4963-9E2C-D2FFDC5E463C.jpg";
import graduateProjectAward from "../image/graduate-project-award.png";
import industrialEngineeringCompetitionCeremony from "./industrial-engineering-competition-ceremony-2026.jpg";
import industrialEngineeringCompetitionAward from "./industrial-engineering-competition-award-2026.png";
import cieHonorableAward from "./cie-student-paper-honorable-award-2026.png";
import orCompetitionAward from "./or-competition-award-2026.png";
import orCompetitionAwardCeremony from "./or-competition-award-ceremony-2026.jpg";
import bestPaperCertificate from "./2025-11-29-ciie2025-best-paper-award-llama3-marketing-copy.png";
import presentationCertificate from "./2025-11-29-ciie2025-presentation-proof-llama3-marketing-copy.png";
import { pageMetadata } from "../site-config";

type Proof = { title: string; image: StaticImageData; alt: string; description?: string; originalHref?: string };

// Evidence for each award in llamaAwards, keyed by rank; the anchor ids are linked from the homepage.
const evidence: Record<(typeof llamaAwards)[number]["rank"], { id: string; note?: string; proofs: Proof[] }> = {
  第一名: {
    id: "first-place",
    proofs: [
      {
        title: "第一名獎狀",
        image: industrialEngineeringCompetitionAward,
        alt: "2026 全國工業工程與管理大學生專題論文與技術報告競賽第一名獎狀",
        originalHref: "/file/industrial-engineering-competition-award-2026.pdf",
      },
      {
        title: "頒獎典禮",
        image: industrialEngineeringCompetitionCeremony,
        alt: "2026 全國工業工程與管理大學生專題論文與技術報告競賽第一名頒獎照片",
      },
    ],
  },
  最佳論文: {
    id: "best-paper",
    note: `研討會論文版本之生成評估：BLEU-3 ${generation.bleu3.ours}、BLEU-4 ${generation.bleu4.ours}、METEOR ${generation.meteor.ours}。`,
    proofs: [
      { title: "最佳論文獎狀", image: bestPaperCertificate, alt: "CIIE 2025 最佳論文獎狀" },
      { title: "論文發表證明", image: presentationCertificate, alt: "CIIE 2025 論文發表證明" },
    ],
  },
  第二名: {
    id: "graduation-project",
    proofs: [{ title: "畢業專題獎狀", image: graduateProjectAward, alt: "逢甲大學工工系 114 學年度畢業專題第二名獎狀" }],
  },
  第三名: {
    id: "or-competition",
    proofs: [
      {
        title: "第三名獎狀",
        image: orCompetitionAward,
        alt: "2026 台灣作業研究學會大專校院專題競賽第三名獎狀",
        originalHref: "/file/or-competition-award-2026.pdf",
      },
      { title: "頒獎典禮", image: orCompetitionAwardCeremony, alt: "2026 作業研究專題競賽第三名頒獎照片" },
    ],
  },
  佳作: {
    id: "cie-honorable",
    proofs: [
      {
        title: "佳作獎狀",
        image: cieHonorableAward,
        alt: "中國工程師學會學生分會 115 年度工程論文競賽工業工程組佳作獎狀",
        originalHref: "/file/cie-student-paper-honorable-award-2026.pdf",
      },
    ],
  },
};

const presentationPhotos = [
  {
    title: "研究成果發表",
    description: "說明研究流程、資料分析方法與個人化文案生成結果。",
    image: presentationPhotoOne,
    alt: "2025 中國工業工程學會年會上台報告照片一",
  },
  {
    title: "口頭簡報與答詢",
    description: "針對 LLaMA 3 結合消費者偏好的研究設計進行口頭發表與答詢。",
    image: presentationPhotoTwo,
    alt: "2025 中國工業工程學會年會上台報告照片二",
  },
];

const stats: StatStripItem[] = [
  { value: String(llamaAwards.length), label: "項獎項", highlight: true },
  { value: String(llamaAwards.filter(award => award.level === "全國").length), label: "項全國競賽" },
  { value: String(llamaAwards.filter(award => award.rank === "最佳論文").length), label: "篇最佳論文" },
];

const toneTopAccent: Record<LlamaAward["tone"], string> = {
  gold: "bg-gradient-to-r from-amber-300/70 via-amber-200/35 to-transparent",
  silver: "bg-gradient-to-r from-zinc-200/50 via-zinc-300/20 to-transparent",
  bronze: "bg-gradient-to-r from-orange-300/60 via-orange-200/25 to-transparent",
  emerald: "bg-gradient-to-r from-emerald-300/60 via-emerald-200/25 to-transparent",
};

const conferenceNavItems = [
  { label: "Overview", href: "#overview" },
  { label: "Awards", href: "#awards" },
  { label: "Presentation", href: "#presentation" },
];

export const metadata = pageMetadata("/conference", "研究獲獎與發表證明", `LLaMA 3 個人化行銷文案研究的 ${llamaAwards.length} 項獎項證明：全國工工專題競賽第一名、CIIE 2025 最佳論文、畢業專題第二名、作業研究專題競賽第三名與工程論文競賽佳作，以及研討會發表照片。`);

export default function ConferencePage() {
  return (
    <SubpageFrame
      items={conferenceNavItems}
      backHref="/#projects"
      backLabel="Projects"
      next={["llama", "icccm"]}
    >
      <section id="overview" className="pb-14 md:pb-16">
        <div className="hero-intro">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Projects", href: "/#projects" },
              { label: "Awards & Proof" },
            ]}
          />
          <p className="mt-5 inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
            <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.6)]" aria-hidden="true" />
            <span>Awards &amp; proof</span>
          </p>
          <h1 className="heading-gradient mt-4 text-3xl font-semibold leading-[1.16] tracking-tight md:text-5xl">
            {awardTitle}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-[1.8] text-ink-secondary md:text-lg">
            「基於 LLaMA 3 模型結合消費者偏好生成個人化產品行銷文案模式」在 2025–2026 年間獲得的獎項與發表證明。
          </p>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)] lg:items-start">
          <div className="flex flex-col gap-4">
            <StatStrip items={stats} columns={3} />
            <div className="surface-panel rounded-2xl p-5 md:p-6">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
                Case study &amp; poster
              </p>
              <p className="mt-2 text-sm leading-7 text-ink-secondary">
                研究動機、方法與三個實驗的完整內容，整理在案例頁。
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/llama-marketing-system" className="btn btn-primary btn-sm">
                  看研究案例 <Arrow />
                </Link>
                <a
                  href="/file/graduation-project-poster.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  研究海報 <Arrow kind="external" />
                </a>
              </div>
            </div>
          </div>

          <div className="surface-panel hero-panel overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-line-subtle px-4 py-3 sm:px-5">
              <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                Quick jump · Awards index
              </span>
              <span className="font-mono text-xs font-medium tracking-[0.16em] text-[rgb(var(--accent)/0.92)] tabular-nums">
                2025–2026
              </span>
            </div>
            <ol className="divide-y divide-line-subtle">
              {llamaAwards.map((award) => {
                const tone = medalTones[award.tone];
                return (
                  <li key={award.name} className={tone.row}>
                    <a
                      href={`#${evidence[award.rank].id}`}
                      className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-surface-hover/70 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[rgb(var(--accent))] sm:gap-4 sm:px-5"
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${tone.medal}`}
                        aria-hidden="true"
                      >
                        {award.medal}
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-sm font-semibold ${tone.rank}`}>{award.rank}</span>
                        <span className="block text-sm leading-6 text-ink">{award.name}</span>
                      </span>
                      <span className="flex items-center gap-2 font-mono text-xs font-medium tracking-[0.16em] text-ink-muted tabular-nums">
                        {award.year}
                        <Arrow kind="down" className="arrow-accent" />
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      <section id="awards" className="section-divider pt-14 md:pt-16">
        <SectionHeader eyebrow="Evidence" title="逐項獎項證明" />
        <div className="mt-8 grid gap-6">
          {llamaAwards.map((award) => {
            const tone = medalTones[award.tone];
            const item = evidence[award.rank];
            return (
              <article
                key={award.name}
                id={item.id}
                data-reveal
                className={`surface-panel relative overflow-hidden rounded-2xl p-5 md:p-6 ${tone.row}`}
              >
                <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-[2px] ${toneTopAccent[award.tone]}`} />
                <header className="flex flex-wrap items-start gap-x-4 gap-y-3">
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${tone.medal}`}
                    aria-hidden="true"
                  >
                    {award.medal}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-base font-semibold tracking-tight ${tone.rank}`}>{award.rank}</p>
                    <h3 className="mt-0.5 text-lg font-semibold leading-7 tracking-tight text-ink md:text-xl">{award.name}</h3>
                    <p className="mt-0.5 text-sm text-ink-muted">{award.category}</p>
                  </div>
                  <p className="tag-chip ml-14 font-mono font-medium text-ink-secondary tabular-nums sm:ml-0">
                    {award.level} · {award.year}
                  </p>
                </header>
                {item.note ? (
                  <p className="surface-inset mt-4 border-l-2 border-l-[rgb(var(--accent)/0.6)] px-4 py-3 text-sm leading-6 text-ink">
                    {item.note}
                  </p>
                ) : null}
                {item.proofs.length ? (
                  <ImageLightboxGallery
                    items={item.proofs}
                    actionLabel="放大查看"
                    cardClassName="surface-card-interactive group flex h-full flex-col overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent)/0.75)]"
                    gridClassName={`mt-5 grid gap-4 ${item.proofs.length > 1 ? "sm:grid-cols-2" : "sm:max-w-md"}`}
                    imageClassName="h-full w-full rounded-lg object-contain transition duration-200 ease-out group-hover:scale-[1.02]"
                    imageSizes="(min-width: 640px) 50vw, 100vw"
                    imageWrapperClassName="flex h-[300px] w-full items-center justify-center bg-cell p-3 md:h-[360px] md:p-4"
                    showTitle
                    titleClassName="text-sm font-semibold text-ink"
                    variant="emerald"
                  />
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      <section id="presentation" className="section-divider mt-14 py-14 md:py-16">
        <SectionHeader
          eyebrow="On stage · CIIE 2025"
          title="研討會口頭發表"
          description="於 2025 中國工業工程學會年會暨學術研討會進行口頭發表，並獲大數據技術與應用領域最佳論文獎。"
        />
        <div data-reveal>
          <ImageLightboxGallery
            items={presentationPhotos}
            actionLabel="放大照片"
            gridClassName="mt-8 grid gap-6 md:grid-cols-2"
            imageClassName="aspect-[4/3] w-full object-cover object-center transition duration-200 ease-out group-hover:scale-[1.02]"
            imageSizes="(min-width: 768px) 50vw, 100vw"
            imageWrapperClassName="w-full bg-cell"
            showDescription
            showTitle
            titleClassName="text-base font-semibold tracking-tight text-ink md:text-lg"
            variant="emerald"
          />
        </div>
      </section>
    </SubpageFrame>
  );
}
