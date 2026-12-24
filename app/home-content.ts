import type { Route } from "next";
import { graduation } from "./resume-highlights";

// The copy of the homepage's first screen. app/(home)/page.tsx shows it, and the loading skeleton
// (app/skeletons/home.tsx) lays the same text out unseen, so its placeholders take the
// lines the text will, at every width.

export const heroIntro = {
  status: "Open to AI Engineer / AI Product Associate",
  headline: "AI Engineer",
  text: `逢甲大學工工碩士生（4+1，${graduation}）。平時在做 LLM 微調、意圖辨識與 n8n 自動化流程，喜歡把研究做出來、也真的接上線跑。`,
  // Below lg the bar has the résumé, so the first action is the projects; from lg it is the résumé.
  projects: "瀏覽精選專案",
  contact: "與我聯繫",
};

export const place = "Taichung, Taiwan";

export const aboutIntro = {
  eyebrow: "Background",
  title: "About Me",
  // Its phrases, each kept whole: a line for each half where one fits (up to the semicolon, then the
  // rest), and else three or four that still end where a reader would pause.
  lead: ["我念工業工程，", "習慣先", "把流程理清楚", "再動手寫程式；", "現在主要研究", "怎麼讓 LLM ", "變得更準、", "也更省成本。"],
  // The program and what the research is about now; name, role and place are in the sidebar.
  facts: { program: "逢甲大學 4+1 碩士班", focus: ["知識蒸餾", "意圖辨識", "n8n 自動化"] },
  paragraphs: [
    "過去修資料分析、工程統計和做 LSTM 用電預測專題時，發現自己滿喜歡處理資料、追數字變化的過程，後來就往 NLP 和 LLM 發展。",
    "合作時我比較在意把事情講清楚。當畢業專題組長遇到模型訓練卡關，就直接問學長姐、翻文獻調整前處理跟超參數；當資料庫與數據分析助教，也讓我更常練習把技術概念講得白話一點。",
  ],
};

// How I work: a habit per point and where it was put to use, only from facts stated elsewhere on the
// site (the roles themselves are in Projects and Experience). Each card links to the page that shows them.
export const workingTraits: { title: string; points: [habit: string, example: string][]; link: { label: string; href: Route } }[] = [
  {
    title: "合作風格",
    points: [
      // academic-experiences.ts (projectLeadership), shown on /llama-marketing-system#role
      ["固定同步進度", "帶畢業專題時每週彙整兩次進度給指導教授，明確拆好組員分工。"],
      // /marketing-automation#handover
      ["留好交接文件", "實習時把憑證到期日、token 更新方式與待辦整理成文件，讓同事直接接手維運。"],
    ],
    link: { label: "查看分工", href: "/llama-marketing-system#role" },
  },
  {
    title: "工程思維",
    points: [
      // the five stages on /marketing-automation#system
      ["先拆流程再串自動化", "把 AI 行銷拆成派工、生成、審核、發布與數據回饋五個階段，用 n8n 串起來跑。"],
      // /marketing-automation#feedback
      ["靠統計篩掉無效改動", "每週看 GA4 漏斗，只把通過 Fisher 檢定（BH 校正）且人工確認過的建議帶進下一輪生成。"],
    ],
    link: { label: "查看流程", href: "/marketing-automation#feedback" },
  },
  {
    title: "跨領域溝通",
    points: [
      // /database-design-tutoring
      ["把查詢邏輯拆開帶", "當資料庫設計助教時，從題目條件一步步拆到 SQL 語法，幫學生理出寫法。"],
      // /conference#presentation (CIIE 2025)
      ["跨領域報告不卡技術詞", "在 CIIE 年會口頭發表 LLaMA 3 行銷文案研究，直接回應不同領域評審的提問。"],
    ],
    link: { label: "查看現場", href: "/conference#presentation" },
  },
];
