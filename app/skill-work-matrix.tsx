"use client";

import { useEffect, useState } from "react";
import Arrow from "./arrow-icon";
import SmartLink, { isExternalHref } from "./smart-link";

type Work = {
  title: string;
  href: string;
  skills: string[];
};

type SkillCategory = {
  key: string;
  title: string;
  description: string;
  groups: { label: string; skills: string[] }[];
  works: Work[];
};

// Every skill below maps to at least one work in the same category.
const categories: SkillCategory[] = [
  {
    key: "01 · LLM / NLP",
    title: "模型與語言處理",
    description: "微調、分類、生成與文本分析",
    groups: [
      {
        label: "Models & fine-tuning",
        skills: ["LLaMA 3", "QLoRA", "PyTorch", "Gemma 4", "BiLSTM", "LSTM", "知識蒸餾"],
      },
      { label: "Text analysis", skills: ["TextRank", "LDA", "SBERT", "BLEU / METEOR"] },
    ],
    works: [
      {
        title: "LLaMA 3 個人化行銷文案系統",
        href: "/llama-marketing-system",
        skills: ["LLaMA 3", "QLoRA", "PyTorch", "TextRank", "LDA", "SBERT", "BLEU / METEOR"],
      },
      {
        title: "國科會計畫：程式碼版本差異註解生成",
        href: "#experience",
        skills: ["LLaMA 3"],
      },
      {
        title: "知識蒸餾 × 意圖辨識問答系統",
        href: "/intent-qa-system",
        skills: ["QLoRA", "Gemma 4", "BiLSTM", "知識蒸餾"],
      },
      {
        title: "ICCCM 2026：LSTM 作文評分與評語生成",
        href: "/icccm",
        skills: ["LSTM"],
      },
    ],
  },
  {
    key: "02 · Data",
    title: "資料分析與統計",
    description: "清理、分群、檢定與洞察",
    groups: [
      { label: "Languages", skills: ["Python", "Pandas", "SQL", "R"] },
      {
        label: "Methods",
        skills: ["K-Means", "HDBSCAN", "UMAP", "Fisher 檢定 + BH", "GA4 漏斗分析"],
      },
    ],
    works: [
      {
        title: "LLaMA 3 消費者偏好分群",
        href: "/llama-marketing-system",
        skills: ["Python", "K-Means", "HDBSCAN", "UMAP"],
      },
      {
        title: "AI 行銷內容自動化：GA4 成效分析",
        href: "/marketing-automation",
        skills: ["Fisher 檢定 + BH", "GA4 漏斗分析"],
      },
      {
        title: "國科會計畫：GitHub 程式碼變更資料處理",
        href: "#experience",
        skills: ["Python"],
      },
      {
        title: "用電趨勢分析",
        href: "/file/electricity-usage-trend-analysis-poster.pdf",
        skills: ["Python"],
      },
      {
        title: "資料庫設計、決策與數據分析助教",
        href: "/database-design-tutoring",
        skills: ["SQL", "R"],
      },
      {
        title: "Google Data Analytics 證照",
        href: "#certificates",
        skills: ["Python", "Pandas", "SQL"],
      },
    ],
  },
  {
    key: "03 · Build & Ship",
    title: "自動化與部署",
    description: "把模型做成可操作的產品",
    groups: [
      { label: "Automation", skills: ["n8n", "OpenAI API", "SERP API", "Google Sheets"] },
      { label: "Web & deploy", skills: ["Node.js", "Next.js", "Tailwind CSS", "Vercel"] },
    ],
    works: [
      {
        title: "AI 行銷內容自動化（51 個 n8n 流程）",
        href: "/marketing-automation",
        skills: ["n8n"],
      },
      {
        title: "LLaMA 3 系統：OpenAI 文案資料增強",
        href: "/llama-marketing-system",
        skills: ["OpenAI API"],
      },
      {
        title: "SEO Entity Analysis Tool",
        href: "https://seo-entity-tool-3lm5u8i6p-kevins-projects-7a74b0ff.vercel.app",
        skills: ["SERP API", "Google Sheets", "Node.js", "Vercel"],
      },
      {
        title: "這個作品集網站（原始碼）",
        href: "https://github.com/brian-kai/my-portfolio",
        skills: ["Next.js", "Tailwind CSS", "Vercel"],
      },
    ],
  },
];

const worksIdFor = (category: SkillCategory) => `skill-works-${category.key.slice(0, 2)}`;

export default function SkillWorkMatrix() {
  // Clicked skill stays selected; hovering with a mouse previews another one.
  const [pinned, setPinned] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const active = hovered ?? pinned;
  // Below lg the cards stack, so each "Used in" list starts collapsed to keep the section short.
  const [expanded, setExpanded] = useState<string[]>([]);
  const toggleWorks = (key: string) =>
    setExpanded((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));

  const matchedCount = pinned
    ? categories.reduce(
        (total, category) => total + category.works.filter((work) => work.skills.includes(pinned)).length,
        0,
      )
    : 0;

  useEffect(() => {
    if (!pinned) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setPinned(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pinned]);

  // Picking a skill answers "where was it used?" in the list at the bottom of its card. On a phone
  // that list is usually below the screen, so bring it into view; nothing moves if it already is.
  useEffect(() => {
    if (!pinned) return;
    const category = categories.find((item) => item.groups.some((group) => group.skills.includes(pinned)));
    const list = category ? document.getElementById(worksIdFor(category)) : null;
    if (!list) return;

    const { top, bottom } = list.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
  }, [pinned]);

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="inline-flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
            <span className="h-px w-4 shrink-0 bg-emerald-300/60" aria-hidden="true" />
            <span>Skills in use</span>
          </p>
          <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em] text-white md:text-3xl">Skills &amp; Tools</h2>
          {/* Two lines are reserved on phones, so selecting a skill never pushes the chips down. */}
          <p aria-live="polite" className="mt-3 min-h-12 max-w-2xl text-sm leading-7 text-slate-400 md:min-h-0 md:text-[15px]">
            {pinned ? (
              <>
                已選取 <span className="font-semibold text-white">{pinned}</span>，標出{" "}
                <span className="font-semibold tabular-nums text-emerald-300">{matchedCount}</span> 件相關作品
                <span className="hidden md:inline">（按 Esc 可清除）</span>。
              </>
            ) : (
              "點選任一技術，會標出實際用到它的作品。"
            )}
          </p>
        </div>
        {pinned ? (
          <button
            type="button"
            onClick={() => setPinned(null)}
            aria-label={`清除選取：${pinned}`}
            className="btn btn-secondary btn-sm w-fit shrink-0 rounded-xl"
          >
            清除選取
          </button>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {categories.map((category) => {
          const categorySkills = category.groups.flatMap((group) => group.skills);
          const activeHere = active !== null && categorySkills.includes(active);
          const matchedWorksCount = activeHere
            ? category.works.filter((work) => work.skills.includes(active)).length
            : 0;
          // Picking a skill opens the list so the matching works are visible.
          const worksOpen = expanded.includes(category.key) || activeHere;
          const worksId = worksIdFor(category);

          return (
            <article
              key={category.key}
              className={`surface-panel flex h-full flex-col rounded-2xl p-5 transition md:p-6 ${
                activeHere
                  ? "border-emerald-300/45 bg-[linear-gradient(180deg,rgba(16,185,129,0.08),rgba(11,17,22,0.88))]"
                  : ""
              }`}
            >
              <div className="flex min-h-6 items-center justify-between gap-2">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {category.key}
                </p>
                {activeHere && matchedWorksCount > 0 ? (
                  <span className="inline-flex items-center rounded-md border border-emerald-300/35 bg-emerald-300/12 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-200">
                    {matchedWorksCount} 件相關
                  </span>
                ) : null}
              </div>
              <h3 className="mt-2 text-xl font-bold text-white">{category.title}</h3>
              <p className="mt-1 text-sm text-slate-400">{category.description}</p>

              {category.groups.map((group) => (
                <div key={group.label} className="mt-5">
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    {group.label}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {group.skills.map((skill) => {
                      const isActive = active === skill;
                      return (
                        <button
                          key={skill}
                          type="button"
                          aria-pressed={pinned === skill}
                          onClick={() => setPinned((current) => (current === skill ? null : skill))}
                          onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(skill)}
                          onPointerLeave={(event) => event.pointerType === "mouse" && setHovered(null)}
                          className={`rounded-lg border px-2.5 py-1.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70 ${
                            isActive
                              ? "border-emerald-300/80 bg-emerald-300/20 text-white shadow-[0_0_0_1px_rgba(110,231,183,0.25)]"
                              : "border-emerald-300/20 bg-emerald-300/[0.06] text-emerald-50 hover:border-emerald-300/50 hover:bg-emerald-300/[0.11]"
                          }`}
                        >
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="mt-6 border-t border-white/10 pt-2 lg:pt-4">
                <p className="hidden font-mono text-xs font-semibold uppercase tracking-[0.16em] text-slate-400 lg:block">
                  Used in
                </p>
                <button
                  type="button"
                  aria-expanded={worksOpen}
                  aria-controls={worksId}
                  onClick={() => toggleWorks(category.key)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70 lg:hidden"
                >
                  <span className="text-sm font-semibold text-slate-300">用在 {category.works.length} 件作品</span>
                  <Arrow kind="down" className={`arrow-accent transition-transform ${worksOpen ? "rotate-180" : ""}`} />
                </button>
                <ul id={worksId} className={`mt-2 scroll-mb-6 lg:block ${worksOpen ? "block" : "hidden"}`}>
                  {category.works.map((work) => {
                    const matched = activeHere && work.skills.includes(active);
                    const dimmed = activeHere && !matched;
                    const external = isExternalHref(work.href);
                    return (
                      <li key={work.title} className="border-b border-dashed border-white/[0.07] last:border-b-0">
                        <SmartLink
                          href={work.href}
                          className={`flex items-baseline justify-between gap-3 py-2.5 text-sm leading-6 transition hover:text-emerald-200 ${
                            matched
                              ? "rounded-r-lg border-l-2 border-emerald-300/75 bg-emerald-300/[0.06] pl-2.5 pr-2 text-white"
                              : dimmed
                                ? "text-slate-500 opacity-50"
                                : "text-slate-200"
                          }`}
                        >
                          <span>{work.title}</span>
                          <Arrow kind={external ? "external" : "right"} className="arrow-accent self-center" />
                        </SmartLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
