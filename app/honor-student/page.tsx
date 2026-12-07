import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { splitLastCharacters } from "../../lib/ui";
import Arrow, { arrowFor } from "../arrow-icon";
import Breadcrumb from "../components/breadcrumb";
import PageBackdrop from "../components/page-backdrop";
import SectionHeader from "../components/section-header";
import StatStrip from "../components/stat-strip";
import TagList from "../components/tag-list";
import ImageLightboxGallery from "../image-lightbox-gallery";
import LightboxImage from "../lightbox-image";
import PageReveal from "../page-reveal";
import { honorSharing } from "../resume-highlights";
import SmartLink from "../smart-link";
import SubpageFooter from "../subpage-footer";
import SubpageNav from "../subpage-nav";

import honorStudentCertificate from "../image/honor-student-certificate.png";
import honorStudentPortrait from "../image/honor-student-portrait.jpg";
import honorStudentPortraitAlt from "../image/honor-student-portrait-alt.jpg";
import honorStudentSharingSession from "../image/honor-student-sharing-session.jpg";

const photos = [
  {
    title: "Recognition Portrait",
    image: honorStudentPortrait,
    alt: "Kai-Chun Huang wearing honor student graduation regalia",
  },
  {
    title: "Graduation Honor Record",
    image: honorStudentPortraitAlt,
    alt: "Kai-Chun Huang in honor student regalia posing for a portrait",
  },
];

// The five evaluation criteria are quoted from the certificate; the evidence under each comes from
// the honor-student application (2026.03) and the rest of this site.
const criteria = [
  {
    key: "01",
    title: "學術成就",
    en: "Academic Achievement",
    evidence: [
      { text: "LLaMA 3 畢業專題：CIIE 2025 最佳論文獎等 5 項獎項", href: "/llama-marketing-system#awards" },
      { text: "擔任畢業專題組長，規劃研究進度與分工" },
      { text: "資料庫設計、決策與數據分析 課程優異表現" },
    ],
  },
  {
    key: "02",
    title: "跨域學習",
    en: "Cross-domain Learning",
    evidence: [
      { text: "修習「工業感測與聯網實作」「人工智慧應用」，完成 LSTM 用電趨勢預測專題", href: "/file/electricity-usage-trend-analysis-poster.pdf" },
      { text: "Google Data Analytics 專業證照：SQL、Tableau、Python 資料分析", href: "/#certificates" },
    ],
  },
  {
    key: "03",
    title: "國際參與",
    en: "International Engagement",
    evidence: [
      { text: "與指導教授合作之研究獲 ICCCM 2026 國際研討會接受口頭發表（日本東京）", href: "/icccm" },
    ],
  },
  {
    key: "04",
    title: "專業實習",
    en: "Professional Practice",
    evidence: [
      { text: "國科會研究計畫助理：程式碼版本差異註解生成模式", href: "/#experience" },
      { text: "資料庫設計、決策與數據分析 課程助教", href: "/database-design-tutoring" },
    ],
  },
  {
    key: "05",
    title: "公共服務與領導",
    en: "Service & Leadership",
    evidence: [
      { text: "系學會活動組長：抽直屬、聖誕傳情副召與文化季攤販長", href: "/student-association" },
      { text: "國中補習班理化助教：協助課堂與課業輔導" },
    ],
  },
];

const sharingTopics = ["課程規劃", "競賽經驗", "研究專題入門"];

const honorNavItems = [
  { label: "Overview", href: "#overview" },
  { label: "Criteria", href: "#criteria" },
  { label: "Sharing", href: "#sharing-session" },
  { label: "Proof", href: "#proof" },
];

export const metadata: Metadata = {
  title: "校級榮譽學生入選",
  description:
    "逢甲大學 115 級榮譽學生入選紀錄：學術成就、跨域學習、國際參與、專業實習與公共服務領導五大面向的對應經歷，以及榮譽學生經驗分享會、官方證書與照片。",
};

/** Keeps the arrow on the same line as the last two characters, so it never wraps alone. */
function GluedArrow({ text, href }: { text: string; href: string }) {
  const [head, tail] = splitLastCharacters(text);
  return (
    <>
      {head}
      <span className="whitespace-nowrap">
        {tail}
        <Arrow kind={arrowFor(href)} className="arrow-accent ml-1 inline-block align-[-0.15em]" />
      </span>
    </>
  );
}

export default function HonorStudentPage() {
  return (
    <main className="theme-amber relative min-h-screen overflow-x-hidden bg-[#0a0806] text-white [overflow-wrap:anywhere]">
      <PageBackdrop theme="amber" />
      <PageReveal />

      <SubpageNav
        items={honorNavItems}
        backHref="/#experience"
        backLabel="Experience"
        widthClassName="max-w-7xl"
        barClassName="border-amber-100/10 bg-[#0a0806]/90"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 pb-16 pt-28 md:pt-32">
        <section id="overview" className="pb-14 md:pb-20">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Experience", href: "/#experience" },
              { label: "校級榮譽學生" },
            ]}
            className="mb-6"
          />

          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-14">
            <div className="hero-intro min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="inline-flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[rgb(var(--accent))]">
                  <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.6)]" aria-hidden="true" />
                  <span>Honors & Recognition</span>
                </p>
                <span className="rounded-lg border border-amber-300/35 bg-amber-300/[0.08] px-2.5 py-0.5 font-mono text-xs font-bold tracking-[0.06em] text-amber-100">
                  2026.06
                </span>
              </div>
              <h1 className="mt-4 text-4xl font-black leading-tight tracking-[-0.025em] md:text-6xl">
                校級榮譽學生
              </h1>
              <p className="mt-3 text-lg font-semibold text-amber-100 md:text-xl">逢甲大學 115 級「榮譽學生」</p>

              <blockquote className="surface-inset mt-8 border-l-2 border-l-amber-300/60 px-5 py-4 md:px-6 md:py-5">
                <p className="text-base leading-8 text-stone-200 md:text-lg md:leading-9">
                  「於學術成就、跨域學習、國際參與、專業實習及公共服務與領導等
                  <span className="font-bold text-amber-200">五大評選面向</span>
                  中，取得
                  <span className="font-bold text-amber-200">兩項以上之卓越成果</span>
                  ，經本校評選，特授予 115 級『榮譽學生』殊榮。」
                </p>
                <footer className="mt-2 text-sm text-stone-400">— 逢甲大學榮譽學生證書</footer>
              </blockquote>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link href="#criteria" className="btn btn-primary rounded-xl">
                  看五大面向 <Arrow kind="down" />
                </Link>
                <Link href="#proof" className="btn btn-secondary rounded-xl">
                  官方證書 <Arrow />
                </Link>
              </div>
            </div>

            <figure className="hero-panel surface-panel relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border-amber-200/20 lg:max-w-none">
              <Image
                src={honorStudentPortrait}
                alt="黃凱浚身著榮譽學生畢業服"
                priority
                sizes="(min-width: 1024px) 420px, 384px"
                className="aspect-[4/5] h-auto w-full object-cover object-[50%_15%]"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0a0806]/95 via-[#0a0806]/65 to-transparent px-5 pb-4 pt-14">
                <span className="block text-lg font-bold text-white">黃凱浚 Kai-Chun Huang</span>
                <span className="text-sm font-semibold text-amber-200">
                  工業工程與系統管理學系
                </span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="criteria" className="border-t border-amber-100/10 py-14 md:py-20">
          <SectionHeader
            eyebrow="Five criteria"
            title="五大評選面向 × 我的對應經歷"
            description="評選面向依證書所列；各面向下方為申請書中對應的經歷，點選可查看詳細內容。"
          />
          {/* Six-column grid on xl: 01–03 take a third each, 04–05 split the second row, so no slot is left empty. */}
          <ol data-reveal-group className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-6">
            {criteria.map((criterion) => (
              <li
                key={criterion.key}
                className="surface-card flex flex-col rounded-2xl p-5 md:p-6 md:last:col-span-2 xl:col-span-2 xl:[&:nth-child(n+4)]:col-span-3"
              >
                <div className="flex items-baseline gap-3.5 border-b border-amber-100/10 pb-4">
                  <span className="stat-value font-mono text-2xl font-black text-amber-300/85">{criterion.key}</span>
                  <div>
                    <h3 className="text-xl font-bold text-white">{criterion.title}</h3>
                    <p className="mt-0.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-stone-400">
                      {criterion.en}
                    </p>
                  </div>
                </div>
                <ul className="mt-4 grid gap-2.5">
                  {criterion.evidence.map((item) => (
                    <li
                      key={item.text}
                      className="border-l border-amber-200/40 pl-3 text-sm leading-6 text-stone-200 break-keep [text-wrap:pretty]"
                    >
                      {item.href ? (
                        <SmartLink href={item.href} className="group transition hover:text-amber-100">
                          <GluedArrow text={item.text} href={item.href} />
                        </SmartLink>
                      ) : (
                        item.text
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section id="sharing-session" className="border-t border-amber-100/10 py-14 md:py-20">
          <SectionHeader eyebrow="After the honor" title="入選之後：把經驗分享給新生" />
          <article
            data-reveal
            className="surface-panel mt-8 grid overflow-hidden rounded-2xl border-amber-300/25 bg-[linear-gradient(135deg,rgba(252,211,77,0.08),rgba(18,14,9,0.88)_55%)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"
          >
            <figure className="flex flex-col justify-center border-b border-amber-200/15 bg-[#0a0806]/60 p-4 md:p-5 lg:border-b-0 lg:border-r">
              <LightboxImage
                src={honorStudentSharingSession}
                alt="黃凱浚在榮譽學生經驗分享會上，向學弟妹介紹榮譽學生五大領域"
                surface="dark"
                roundedClassName="rounded-xl"
                className="aspect-[4/3] h-auto w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, calc(100vw - 80px)"
              />
              <figcaption className="mt-3 px-1 text-sm leading-6 text-stone-300">
                學長姐經驗分享現場：以「榮譽學生五大領域」為題，分享如何選擇適合自己的方向。
              </figcaption>
            </figure>

            <div className="flex min-w-0 flex-col p-6 md:p-8">
              <p className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.16em] text-amber-200">
                <span className="h-px w-3.5 shrink-0 bg-amber-300/70" aria-hidden="true" />
                <span>{honorSharing.badge}</span>
              </p>
              <h3 className="mt-3 text-2xl font-bold text-white [text-wrap:balance] md:text-3xl">
                {honorSharing.title}
              </h3>
              <p className="mt-2 font-mono text-sm text-stone-400">{honorSharing.meta}</p>
              <p className="mt-5 text-base leading-8 text-stone-200 [text-wrap:pretty]">{honorSharing.description}</p>
              <TagList items={sharingTopics} variant="accent" className="mt-6" />
              <div className="mt-8 lg:mt-auto lg:pt-8">
                <StatStrip
                  columns={2}
                  items={[
                    { value: "≈100", label: "位大一新生", highlight: true },
                    { value: String(sharingTopics.length), label: "分享主題" },
                  ]}
                />
              </div>
            </div>
          </article>
        </section>

        <section id="proof" className="border-t border-amber-100/10 py-14 md:py-20">
          <SectionHeader eyebrow="Official proof" title="官方證書與紀錄照片" />
          <div data-reveal-group className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <figure className="surface-panel rounded-2xl p-3 md:p-4">
              <LightboxImage
                src={honorStudentCertificate}
                alt="逢甲大學榮譽學生證書"
                surface="paper"
                roundedClassName="rounded-xl"
                className="h-auto w-full object-contain"
                sizes="(min-width: 1280px) 520px, (min-width: 1024px) 42vw, calc(100vw - 48px)"
              />
              <figcaption className="mt-3 px-1 text-sm leading-6 text-stone-400">
                逢甲大學正式核發之榮譽學生證書（點圖可放大）。
              </figcaption>
            </figure>
            <ImageLightboxGallery
              items={photos}
              actionLabel="放大照片"
              gridClassName="grid gap-6 sm:grid-cols-2"
              imageClassName="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.02]"
              imageSizes="(min-width: 1280px) 340px, (min-width: 640px) 50vw, 100vw"
              imageWrapperClassName="h-[360px] w-full overflow-hidden border-b border-amber-100/10 bg-[#0a0806]/60 md:h-[420px]"
              showTitle
              variant="amber"
            />
          </div>
        </section>

        <SubpageFooter next={["association", "tutoring"]} />
      </div>
    </main>
  );
}
