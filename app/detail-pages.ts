import type { MetadataRoute, Route } from "next";
import { awardTitle } from "./llama-awards";
import { accuracy, automation } from "./project-facts";
import { homeSections, type HomeSection } from "./site-links";

/** The path of a page of the app other than the homepage; `detailPages` must describe each of them. */
export type DetailPath = Exclude<Route, "/" | `${string}${"?" | "#" | ":"}${string}`>;

type DetailPage = {
  /** The homepage section it belongs to, the way back from it. */
  section: HomeSection;
  /** Where in that section the way back lands, if not at its top. */
  landsAt?: `#${string}`;
  /** How other pages introduce it. */
  kind: string;
  title: string;
  note: string;
  /** Its name in its own breadcrumb, where the title is too long. */
  crumb?: string;
  /** The two pages it suggests reading next. */
  next: readonly [DetailPath, DetailPath];
} & Pick<MetadataRoute.Sitemap[number], "changeFrequency" | "priority">;

export const detailPages = {
  "/llama-marketing-system": {
    section: "#projects",
    kind: "Case study · Research",
    title: "LLaMA 3 個人化行銷文案系統",
    crumb: "LLaMA 3 行銷文案系統",
    note: "QLoRA 微調、消費者偏好分群與生成評估",
    next: ["/conference", "/marketing-automation"],
    changeFrequency: "yearly",
    priority: 0.7,
  },
  "/marketing-automation": {
    section: "#projects",
    kind: "Case study · Internship",
    title: "AI 行銷內容自動化",
    note: `${automation.workflows} 個 n8n 工作流程、LLM 品質檢查與成效回饋`,
    next: ["/llama-marketing-system", "/intent-qa-system"],
    changeFrequency: "yearly",
    priority: 0.7,
  },
  "/intent-qa-system": {
    section: "#projects",
    kind: "Case study · Best Paper",
    title: "知識蒸餾 × 意圖辨識問答系統",
    note: `意圖分類準確率 ${accuracy.before}% → ${accuracy.after}%`,
    next: ["/llama-marketing-system", "/marketing-automation"],
    changeFrequency: "monthly",
    priority: 0.6,
  },
  "/conference": {
    section: "#projects",
    kind: "Awards & proof",
    title: awardTitle,
    crumb: "Awards & Proof",
    note: "獎狀、頒獎典禮與研討會發表證明",
    next: ["/llama-marketing-system", "/icccm"],
    changeFrequency: "yearly",
    priority: 0.6,
  },
  "/icccm": {
    section: "#projects",
    kind: "International conference",
    title: "ICCCM 2026：LSTM 作文評分與評語生成",
    crumb: "ICCCM 2026",
    note: "獲接受發表 · 日本東京",
    next: ["/conference", "/intent-qa-system"],
    changeFrequency: "yearly",
    priority: 0.6,
  },
  "/honor-student": {
    section: "#experience",
    kind: "Honor",
    title: "校級榮譽學生",
    note: "五大評選面向與對應經歷",
    next: ["/student-association", "/database-design-tutoring"],
    changeFrequency: "yearly",
    priority: 0.5,
  },
  "/student-association": {
    section: "#experience",
    landsAt: "#student-association",
    kind: "Leadership",
    title: "系學會活動組長",
    note: "三場活動負責人與服務獎狀",
    next: ["/honor-student", "/database-design-tutoring"],
    changeFrequency: "yearly",
    priority: 0.4,
  },
  "/database-design-tutoring": {
    section: "#experience",
    kind: "Teaching",
    title: "資料庫設計課程助教",
    note: "SQL 輔導、設計引導與上機考流程",
    next: ["/honor-student", "/student-association"],
    changeFrequency: "yearly",
    priority: 0.4,
  },
} as const satisfies Record<DetailPath, DetailPage>;

/** The section a detail page belongs to, and where its back link lands. */
export function wayBack(path: DetailPath): { label: string; section: Route; href: Route } {
  const { section, landsAt }: DetailPage = detailPages[path];
  const label = homeSections.find(({ href }) => href === section)!.label;
  return { label, section: `/${section}`, href: `/${landsAt ?? section}` };
}
