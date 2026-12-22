import { automation, minutes } from "./project-facts";
// Source: Huang_Kai-Chun_Resume.pdf (public/file), pages 1–2. The n8n workflow count is the exception:
// it follows the panorama on /marketing-automation (52 active at the 2026-09-27 review), not the résumé's 51.
// Figures are the outcomes recorded in the resume, not live service counters.
export const honorMonth = "2026.06";
export const graduation = "預計 2027.07 畢業";
export type EducationItem = {
  degree: string;
  school: string;
  period: string;
  detail: string;
  note?: string;
  coursework?: string[];
};

export const education: EducationItem[] = [
  {
    degree: "工業工程與系統管理學系 碩士班",
    school: "逢甲大學",
    period: graduation,
    detail: "4+1 學碩一貫學程",
    coursework: ["Intro to AI", "Manufacturing Data Science", "Decision Support Systems"],
  },
  {
    degree: "工業工程與系統管理學系 學士",
    school: "逢甲大學",
    period: `2022.09–${honorMonth}`,
    detail: "GPA 3.9 / 4.3",
    note: "115 級校級榮譽學生",
  },
];

export const workflowInternship = {
  title: "AI 工作流程研究實習生",
  period: "2026.07–2026.09",
  description:
    `建置並部署 ${automation.workflows} 個 n8n 工作流程，串接 AI 生成、LLM 品質檢查與 ${automation.platforms} 個發布平台；每篇內容處理時間由 ${automation.before} 分鐘縮短為 ${automation.after} 分鐘，執行成功率達 ${automation.success}%，累計發布 ${automation.posts} 篇內容。結合 GA4 漏斗分析、統計檢定與人工核准，持續改善行銷自動化流程。`,
  href: "/marketing-automation" as const,
  action: "看案例研究",
};

export const honorSharing = {
  title: "榮譽學生經驗分享會受邀講者",
  period: "2026.09",
  badge: "Invited Student Speaker",
  description:
    "以榮譽學生身分，向約 100 位大一新生分享課程規劃、競賽經驗與研究專題入門方法，協助新生認識大學學習與研究參與的方向。",
  href: "/honor-student#sharing-session" as const,
  action: "看分享會",
};

export const courseHonors = [
  { title: "資料庫設計 課程優異表現", date: "2024.12", issuer: "逢甲大學" },
  { title: "決策與數據分析 課程優異表現", date: "2025.12", issuer: "逢甲大學" },
];

export const cieAward = {
  title: "2026 中國工程師學會學生分會工程論文競賽",
  result: "Honorable Award — Industrial Engineering Division",
  date: "2026.07",
  project: "基於 LLaMA 3 模型結合消費者偏好生成個人化產品行銷文案模式",
};

export const automationMetrics = [
  { value: minutes, label: "分鐘 / 篇內容" },
  { value: `${automation.success}%`, label: "工作流程執行成功率" },
  { value: String(automation.workflows), label: "n8n 工作流程" },
  { value: String(automation.posts), label: "篇已發布內容" },
];
