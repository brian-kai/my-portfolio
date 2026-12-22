import { automation } from "./project-facts";
import { seoDemoUrl } from "./site-config";
export type Work = {
  title: string;
  href: string;
  skills: string[];
};

export type SkillCategory = {
  key: string;
  title: string;
  description: string;
  groups: { label: string; skills: string[] }[];
  works: Work[];
};

/**
 * Selected when the page loads, so the link between a skill and the works that use it is visible
 * before anyone clicks. It is the model of the LLM fine-tuning work the hero leads with; it must be
 * a listed skill that highlights at least one work (tests/properties/content.property.test.ts).
 */
export const defaultSkill = "LLaMA 3";

/** What to do next, under the matrix's title: while a skill is selected, and while none is. */
export const skillHints = {
  another: "點選其他技術標籤即可切換。",
  none: "點選下方任一技術標籤，即可標出實際用到它的作品。",
};

// Every skill maps to at least one work in the same category, and every work's skills are listed
// in that category (tests/properties/content.property.test.ts).
export const categories: SkillCategory[] = [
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
        title: `AI 行銷內容自動化（${automation.workflows} 個 n8n 流程）`,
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
        href: seoDemoUrl,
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

/** The matrix's texts that may wrap; app/(home)/page.tsx sets their line breaks for it. */
export const matrixTexts = [
  ...Object.values(skillHints),
  ...categories.flatMap(({ description, works }) => [description, ...works.map(({ title }) => title)]),
];
