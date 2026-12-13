import { cieAward } from "./resume-highlights";

// Awards earned by the LLaMA 3 graduation project; shown on the homepage and the case-study page.
export const medalTones = {
  gold: {
    medal: "bg-amber-300 text-ink-inverse ring-1 ring-amber-200/50",
    rank: "text-amber-300",
    row: "bg-[linear-gradient(90deg,rgba(251,191,36,0.08),transparent_60%)]",
  },
  silver: {
    medal: "bg-zinc-200 text-ink-inverse ring-1 ring-white/40",
    rank: "text-ink",
    row: "",
  },
  bronze: {
    medal: "bg-orange-300 text-ink-inverse ring-1 ring-orange-200/45",
    rank: "text-orange-300",
    row: "",
  },
  emerald: {
    medal: "bg-emerald-300 text-ink-inverse ring-1 ring-emerald-200/50",
    rank: "text-emerald-300",
    row: "",
  },
};

export type LlamaAward = {
  medal: string;
  rank: string;
  tone: keyof typeof medalTones;
  name: string;
  /** Compact name for chips where the full competition title will not fit. */
  short: string;
  category: string;
  level: string;
  year: string;
};

export const llamaAwards = [
  { medal: "1", rank: "第一名", tone: "gold", name: "全國工業工程與管理大學生專題論文與技術報告競賽", short: "全國工工專題競賽", category: "服務系統與科技管理組", level: "全國", year: "2026" },
  { medal: "★", rank: "最佳論文", tone: "gold", name: "中國工業工程學會年會暨學術研討會", short: "CIIE 2025 年會", category: "大數據技術與應用領域", level: "學會", year: "2025" },
  { medal: "2", rank: "第二名", tone: "silver", name: "逢甲大學工工系畢業專題", short: "工工系畢業專題", category: "114 學年度", level: "校內", year: "2026" },
  { medal: "3", rank: "第三名", tone: "bronze", name: "台灣作業研究學會大專校院專題競賽", short: "作業研究學會專題競賽", category: "人工智慧與大數據分析組", level: "全國", year: "2026" },
  { medal: "✓", rank: "佳作", tone: "emerald", name: cieAward.title.replace(/^\d{4}\s*/, ""), short: "工程師學會論文競賽", category: "工業工程組", level: "全國", year: "2026" },
] as const satisfies readonly LlamaAward[];

export const awardTitle = `一份研究，${new Intl.NumberFormat("zh-Hant-u-nu-hanidec").format(llamaAwards.length)}項肯定`;
