import { graduation } from "./resume-highlights";

// The copy of the homepage's first screen. app/(home)/page.tsx shows it, and the loading skeleton
// (app/skeletons/home.tsx) lays the same text out unseen, so its placeholders take the
// lines the text will, at every width.

// Every section, for the sidebar nav (numbered 01–07), the menu drawer and the footer. In page
// order: the sidebar's numbers and the reading-line rule both follow it.
export const navItems = [
  { label: "About", href: "#about" },
  { label: "Proof", href: "#proof" },
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Certificates", href: "#certificates" },
  { label: "Skills", href: "#skills" },
  { label: "Contact", href: "#contact" },
];

export const heroIntro = {
  status: "Open to AI Engineer / AI Product Associate",
  headline: "AI Engineer",
  text: `逢甲大學工業工程碩士生（4+1 學碩一貫，${graduation}），結合 LLM 應用與 AI 工作流程自動化：從模型微調與評估，到實際上線運作的自動化系統。`,
  // Below lg the bar has the résumé, so the first action is the projects; from lg it is the résumé.
  projects: "瀏覽精選專案",
  contact: "與我聯繫",
};

export const place = "Taichung, Taiwan";

export const aboutIntro = {
  eyebrow: "Background",
  title: "About Me",
  // Its phrases, each kept whole: two even lines where they fit, the first ending on "AI" rather
  // than on a comma, and else one clause to a line.
  lead: ["我從工業工程的系統思維出發，", "用資料與 AI ", "把問題拆清楚，", "做出能實際使用的解法。"],
  // Program, focus and place on a line each, so no separator is left at a line end.
  facts: { program: "逢甲大學 4+1 碩士班", focus: "NLP · LLM · Automation" },
  paragraphs: [
    "工業工程讓我習慣從流程與系統的角度看問題。在資料分析、工程統計與決策分析等課程，以及用 LSTM 預測用電趨勢的 AI 課程專題中，我發現自己最享受用資料和模型解決問題的過程，也因此一路投入 NLP 與 LLM 的研究與實作。",
    "合作時，我最在意溝通與把事情講清楚。擔任畢業專題組長時，模型訓練一度卡關，我主動請教學長姐、查閱文獻，重新調整資料處理與超參數，直到模型穩定；擔任助教的經驗，也讓我習慣把複雜的概念轉成別人聽得懂的說明。",
  ],
};

// How I work: a principle per point, backed only by facts stated elsewhere on the site (the
// roles themselves are in Projects and Experience). Each card links to the page that shows them.
export const workingTraits = [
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
