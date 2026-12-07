import Link from "next/link";
import Arrow from "../arrow-icon";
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

import tutoringPhotoOne from "../image/6BD131C2-112B-48C8-B90B-FD36B7C5F348.jpg";
import tutoringPhotoTwo from "../image/96339D99-F8F2-4006-966F-1B68C750CA3C.jpg";
import { pageMetadata } from "../site-config";

// Sources: the autobiography (2026-03: 100 分、單科第一、系友獎學金; TA duties) and the homepage experience entry.

const photos = [
  {
    title: "課後輔導講解",
    image: tutoringPhotoOne,
    alt: "資料庫設計夜間輔導課堂講解照片",
    description: "協助學生拆解 SQL 題目條件、資料表關聯與查詢撰寫邏輯。",
  },
  {
    title: "上機考操作說明",
    image: tutoringPhotoTwo,
    alt: "資料庫設計上機考操作說明照片",
    description: "說明考試環境、資料匯入、查詢執行、結果檢查與檔案繳交流程。",
  },
];

const stats = [
  { value: "100", label: "修課成績（單科第一）", highlight: true },
  { value: "2", label: "學期擔任助教" },
  { value: "4", label: "教學主題" },
];

const journey = [
  {
    date: "2024.12",
    tag: "Student",
    title: "修習資料庫設計：100 分、單科第一名",
    text: "獲系友獎學金「專業課程成績優異獎」。",
  },
  {
    date: "113-2 · 2025.02–06",
    tag: "TA",
    title: "第一次擔任課程助教",
    text: "協助課程教學與夜間輔導，解答作業與 SQL 問題。",
  },
  {
    date: "114-2 · 2026.02–06",
    tag: "TA",
    title: "再次受邀擔任助教",
    text: "延續輔導工作，並協助上機考流程說明。",
  },
];

const topics = ["關聯式綱要設計", "SQL 查詢", "正規化", "資料庫管理"];

const work = [
  {
    title: "SQL 輔導",
    en: "SQL tutoring",
    text: "從題目條件拆解到語法撰寫，帶學生理解查詢邏輯。",
    points: ["SELECT / JOIN / GROUP BY", "查詢條件判讀", "錯誤訊息與結果檢查"],
  },
  {
    title: "資料庫設計引導",
    en: "Design support",
    text: "釐清資料表設計、欄位關係與作業實作上的問題。",
    points: ["資料表關聯判讀", "作業問題釐清", "設計邏輯說明"],
  },
  {
    title: "上機考流程",
    en: "Lab exam workflow",
    text: "把上機考拆成可操作的步驟，降低正式測驗時的臨場失誤。",
    points: ["考試環境確認", "資料匯入與查詢執行", "結果檢查與檔案繳交"],
  },
  {
    title: "課程協作",
    en: "Course operations",
    text: "協助教師掌握學生進度並整理課程資料。",
    points: ["檢查學生課堂進度", "解答學生問題", "整理課程相關資料"],
  },
];

const tutoringNavItems = [
  { label: "Overview", href: "#overview" },
  { label: "Journey", href: "#journey" },
  { label: "Work", href: "#work" },
  { label: "Photos", href: "#photos" },
];

export const metadata = pageMetadata("/database-design-tutoring", "資料庫設計課程助教", "逢甲大學資料庫設計課程以 100 分、單科第一修畢後，於 113-2、114-2 學期擔任該課程助教，負責 SQL 輔導、資料庫設計引導與上機考流程說明。");

export default function DatabaseDesignTutoringPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#070b0e] text-white [overflow-wrap:anywhere]">
      <PageBackdrop theme="emerald" />
      <PageReveal />
      <SubpageNav items={tutoringNavItems} backHref="/#experience" backLabel="Experience" />

      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-16 pt-28 md:pt-32">
        <section id="overview" className="pb-14 md:pb-20">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Experience", href: "/#experience" },
              { label: "資料庫設計課程助教" },
            ]}
            className="mb-6"
          />

          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
            <div className="hero-intro min-w-0">
              <p className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[rgb(var(--accent))]">
                <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.6)]" aria-hidden="true" />
                <span>Teaching Assistant</span>
                <span className="font-sans text-sm font-medium normal-case tracking-normal text-slate-300">
                  · 逢甲大學工業工程與系統管理學系
                </span>
              </p>
              <h1 className="mt-4 text-3xl font-black leading-tight tracking-[-0.025em] md:text-5xl">
                資料庫設計課程助教
              </h1>
              <p className="mt-5 text-base leading-8 text-slate-300 md:text-lg">
                以 <span className="font-bold text-amber-200">100 分、單科第一</span> 修畢這門課後，
                回到課堂擔任助教，把 SQL 查詢、資料表設計與上機考流程，拆解成學生能一步步照做的學習步驟。
              </p>
              <StatStrip items={stats} columns={3} className="mt-8" />
            </div>

            <figure className="hero-panel surface-panel relative overflow-hidden rounded-2xl">
              <LightboxImage
                src={tutoringPhotoOne}
                alt="資料庫設計夜間輔導課堂講解照片"
                priority
                surface="dark"
                roundedClassName="rounded-2xl"
                sizes="(min-width: 1024px) 480px, 100vw"
                className="aspect-[4/3] h-auto w-full object-cover transition duration-300 group-hover:scale-[1.02]"
              />
              <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 rounded-b-2xl bg-gradient-to-t from-[#070b0e]/95 via-[#070b0e]/60 to-transparent px-5 pb-3.5 pt-12 text-sm font-semibold text-slate-100">
                夜間輔導：拆解 SQL 題目條件與查詢邏輯
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="journey" className="border-t border-white/10 py-14 md:py-16">
          <SectionHeader eyebrow="From student to TA" title="從修課第一名，到回來教這門課" />
          <ol data-reveal-group className="mt-8 grid gap-4 md:grid-cols-3">
            {journey.map((step, index) => (
              <li
                key={step.date}
                className={`surface-card relative flex flex-col rounded-2xl p-5 md:p-6 ${
                  index === 0
                    ? "border-amber-300/35 bg-[linear-gradient(150deg,rgba(252,211,77,0.1),rgba(255,255,255,0.03)_60%)]"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="stat-value font-mono text-sm font-semibold text-slate-300">{step.date}</span>
                  <span
                    className={`rounded-lg border px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-[0.14em] ${
                      index === 0
                        ? "border-amber-300/40 bg-amber-300/[0.1] text-amber-200"
                        : "border-emerald-300/40 bg-emerald-300/[0.08] text-emerald-200"
                    }`}
                  >
                    {step.tag}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold leading-7 text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{step.text}</p>
              </li>
            ))}
          </ol>
          <TagList label="Course topics" items={topics} className="mt-6" />
        </section>

        <section id="work" className="border-t border-white/10 py-14 md:py-16">
          <SectionHeader eyebrow="What I did" title="助教工作內容" />
          <div data-reveal-group className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {work.map((item) => (
              <article key={item.title} className="surface-card flex flex-col rounded-2xl p-5">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{item.en}</p>
                <h3 className="mt-2 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{item.text}</p>
                <ul className="mt-4 grid gap-2 border-t border-white/10 pt-4">
                  {item.points.map((point) => (
                    <li key={point} className="border-l border-emerald-300/40 pl-3 text-sm leading-6 text-slate-200">
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section id="photos" className="border-t border-white/10 py-14 md:py-16">
          <SectionHeader eyebrow="Record" title="輔導與上機考紀錄" />
          <div data-reveal className="mt-8">
            <ImageLightboxGallery
              items={photos}
              actionLabel="放大照片"
              showDescription
              showTitle
              variant="emerald"
              gridClassName="grid gap-5 md:grid-cols-2 md:gap-6"
              imageClassName="aspect-[4/3] w-full object-cover object-center transition duration-300 group-hover:scale-[1.02]"
              imageWrapperClassName="w-full overflow-hidden border-b border-white/10"
              imageSizes="(min-width: 768px) 50vw, 100vw"
            />
          </div>

          <aside
            data-reveal
            className="surface-panel mt-10 flex flex-col gap-4 rounded-2xl p-5 md:flex-row md:items-center md:justify-between md:p-6"
          >
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-sky-300">
                Also teaching · 114-1
              </p>
              <h3 className="mt-1.5 text-lg font-bold text-white">決策與數據分析 課程助教</h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-300">
                同樣以 100 分修畢後擔任助教，指導學生以 R 進行資料前處理、探索性分析與模型建構。
              </p>
            </div>
            <Link href="/#experience" className="link-arrow shrink-0">
              看所有經歷 <Arrow />
            </Link>
          </aside>
        </section>

        <SubpageFooter next={["honor", "association"]} />
      </div>
    </main>
  );
}
