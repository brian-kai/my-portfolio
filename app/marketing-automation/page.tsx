import BarMetric from "../components/bar-metric";
import Breadcrumb from "../components/breadcrumb";
import PageBackdrop from "../components/page-backdrop";
import PipelineFlow, { type PipelineStep } from "../components/pipeline-flow";
import SectionHeader from "../components/section-header";
import StatStrip, { type StatStripItem } from "../components/stat-strip";
import TagList from "../components/tag-list";
import LightboxImage from "../lightbox-image";
import PageReveal from "../page-reveal";
import { automationMetrics, workflowInternship } from "../resume-highlights";
import SubpageFooter from "../subpage-footer";
import SubpageNav from "../subpage-nav";
import workflowOverview from "./images/hreasy-n8n-workflow-overview.webp";
import { pageMetadata } from "../site-config";

// Sources: Huang_Kai-Chun_Resume.pdf (experience section) and the n8n workflow overview diagram on this page.

const period = workflowInternship.meta.split("｜")[1];

const heroStats: StatStripItem[] = automationMetrics.map((metric, index) => ({
  value: metric.value,
  label: metric.label,
  highlight: index === 0,
}));

const problems = [
  {
    index: "01",
    title: "人工製作與發布太耗時",
    text: "人工製作並發布一篇內容約需 30 分鐘，而且同一份內容要發布到 4 個平台。",
  },
  {
    index: "02",
    title: "影像模型的字與版面會出錯",
    text: "直接用影像模型產生輪播圖，常出現中文錯字與版面跑位。",
  },
  {
    index: "03",
    title: "草稿品質與 API 都不穩定",
    text: "生成的草稿品質不一，外部 API 也會逾時或被限流，需要流程自己處理，而不是靠人盯著重跑。",
  },
];

const stages: PipelineStep[] = [
  {
    index: "01",
    title: "派工與內容準備",
    detail: "依內容計畫定期派工，將產品、受眾與品牌素材組成生成任務。",
  },
  {
    index: "02",
    title: "五路內容生成",
    detail: "同一批任務分別生成 Facebook 長文、HTML 輪播圖、數字人影片、Threads 卡片與 LinkedIn 草稿。",
  },
  {
    index: "03",
    title: "AI 審核與人工核准",
    detail: "LLM 品質檢查先把關，未達標的草稿退回重寫；通過後寄出審核信，由人工核准、退回或指定重做。",
    accent: true,
  },
  {
    index: "04",
    title: "多平台發布",
    detail: "透過 Meta API（Facebook Pages、Instagram Graph、Threads）將內容發布到 4 個平台，並回寫發布紀錄。",
  },
  {
    index: "05",
    title: "成效回饋",
    detail: "每週分析 GA4 漏斗；通過統計檢定且經人工核准的建議，才會帶入下一輪生成。",
  },
];

const safeguards = [
  {
    label: "Structured output",
    title: "結構化 JSON 輸出",
    text: "生成與審核的提示都設計成結構化 JSON 輸出，下游節點直接讀取欄位，不必解析自由文字。",
  },
  {
    label: "LLM quality check",
    title: "LLM 品質檢查",
    text: "每份草稿先經過 LLM 品質檢查，未達標的自動退回重寫，通過才進入發布。",
  },
  {
    label: "Automatic retries",
    title: "逾時與限流自動重試",
    text: "遇到 API 逾時或 rate limit 錯誤時自動重試，流程不會因為單次失敗而中斷。",
  },
];

const feedbackSteps = [
  ["每週 GA4 漏斗分析", "每週擷取 GA4 的站上行為與各階段漏斗數據。"],
  ["統計檢定", "以 Fisher 精確檢定比較差異，並用 Benjamini–Hochberg 校正多重比較。"],
  ["人工核准", "只有通過檢定、且經人工核准的改善方案才會被採用。"],
  ["帶入下一輪", "核准的建議回寫到生成提示，進入下一輪內容製作。"],
];

const techStack = [
  "n8n",
  "JavaScript",
  "OpenAI API",
  "Gemini API",
  "Meta APIs",
  "GA4",
  "HTML Templates",
  "Fisher’s Exact Test",
  "Benjamini–Hochberg",
];

const automationNavItems = [
  { label: "Overview", href: "#overview" },
  { label: "Problem", href: "#problem" },
  { label: "System", href: "#system" },
  { label: "Reliability", href: "#reliability" },
  { label: "Carousel", href: "#carousel" },
  { label: "Feedback", href: "#feedback" },
  { label: "Handover", href: "#handover" },
];

export const metadata = pageMetadata("/marketing-automation", "AI 行銷內容自動化", "ZOUSTEC AI 工作流程研究實習：以 51 個 n8n 工作流程串接 AI 生成、LLM 品質檢查與 4 個發布平台，每篇內容由 30 分鐘縮短為 2 分鐘、執行成功率 97.1%，並以 GA4 與統計檢定回饋改善。");

function FlowArrow() {
  return (
    <span aria-hidden="true" className="flex shrink-0 items-center justify-center text-emerald-300/85 md:px-0.5">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 rotate-90 md:rotate-0">
        <path d="M4 10h11m-4-4.5L15.5 10 11 14.5" />
      </svg>
    </span>
  );
}

export default function MarketingAutomationPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#070b0e] text-white [overflow-wrap:anywhere]">
      <PageBackdrop theme="emerald" />
      <PageReveal />
      <SubpageNav items={automationNavItems} backHref="/#projects" backLabel="Projects" />

      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-16 pt-28 md:pt-32">
        <section id="overview" className="pb-12 md:pb-16">
          <Breadcrumb
            items={[
              { label: "Home", href: "/" },
              { label: "Projects", href: "/#projects" },
              { label: "AI 行銷內容自動化" },
            ]}
          />

          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="inline-flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
              <span className="h-px w-4 shrink-0 bg-emerald-300/60" aria-hidden="true" />
              <span>Case study · Internship</span>
            </p>
            <span className="inline-flex items-center rounded-lg border border-amber-300/35 bg-amber-300/[0.08] px-3 py-1 font-mono text-xs font-semibold text-amber-200">
              ZOUSTEC · {period}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-black leading-tight md:text-5xl lg:text-[3.4rem]">
            AI 行銷內容自動化
          </h1>
          <p className="mt-3 text-lg font-semibold text-emerald-100">{workflowInternship.title}</p>
          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-300 md:text-lg">
            把內容的生成、審核、發布與成效分析，接成一條會自己把關、也會從數據學習的工作流程，讓團隊不必再重複同樣的人工操作。
          </p>

          <StatStrip items={heroStats} columns={4} className="mt-8" />
          <p className="mt-3 text-sm leading-6 text-slate-400">
            數據為實習期間的專案成果紀錄，並非即時服務數字。
          </p>
        </section>

        <section id="problem" className="section-divider py-12 md:py-16">
          <SectionHeader eyebrow="01 · Problem" title="原本的內容流程卡在三個地方" />

          <div className="mt-8 grid gap-4 md:grid-cols-3" data-reveal-group>
            {problems.map((problem) => (
              <article key={problem.title} className="surface-card rounded-2xl p-5 md:p-6">
                <p className="font-mono text-xs font-bold tracking-[0.14em] text-emerald-300">
                  {problem.index}
                </p>
                <h3 className="mt-2 text-lg font-bold text-white">{problem.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-slate-300">{problem.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="system" className="section-divider py-12 md:py-16">
          <SectionHeader
            eyebrow="02 · System"
            title="51 個 n8n 工作流程，串成一個循環"
            description="從派工、生成、審核到發布，最後再把成效數據帶回下一輪生成。"
          />

          <PipelineFlow label="5-stage automation loop" steps={stages} className="mt-8" />

          <figure className="mt-8" data-reveal>
            <div className="surface-panel rounded-2xl p-2 md:p-3">
              <LightboxImage
                src={workflowOverview}
                alt="HReasy n8n AI 內容生成、審核、發布與成效回饋全景圖"
                sizes="(min-width: 1152px) 1104px, 100vw"
                surface="dark"
                roundedClassName="rounded-xl"
                className="h-auto w-full"
              />
            </div>
            <figcaption className="mt-3 text-sm leading-6 text-slate-400">
              完整流程全景圖（點圖可放大）：資料來源 → 派工 → 五路內容生成與 AI 審核 → 審核分流與發布 → Instagram 互動 → GA4 成效分析 → 核准建議回饋。
            </figcaption>
          </figure>
        </section>

        <section id="reliability" className="section-divider py-12 md:py-16">
          <SectionHeader eyebrow="03 · Reliability" title="讓流程自己把關：品質檢查與自動重試" />

          <div className="surface-panel mt-8 rounded-2xl p-5 md:p-6" data-reveal>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Quality loop
            </p>
            <div className="mt-4 flex flex-col gap-2 md:flex-row md:items-stretch">
              <div className="surface-inset flex-1 px-4 py-3.5">
                <p className="font-bold text-white">AI 生成草稿</p>
                <p className="mt-1 text-sm leading-6 text-slate-400">結構化 JSON 輸出</p>
              </div>
              <FlowArrow />
              <div className="surface-inset flex-1 border-[rgb(var(--accent)/0.35)] bg-[rgb(var(--accent)/0.07)] px-4 py-3.5">
                <p className="font-bold text-white">LLM 品質檢查</p>
                <p className="mt-1 text-sm leading-6 text-emerald-100/85">通過才放行</p>
              </div>
              <FlowArrow />
              <div className="surface-inset flex-1 px-4 py-3.5">
                <p className="font-bold text-white">發布到 4 個平台</p>
                <p className="mt-1 text-sm leading-6 text-slate-400">回寫發布紀錄</p>
              </div>
            </div>
            <ul className="mt-4 grid gap-3 text-sm leading-6 text-slate-300 md:grid-cols-2">
              <li className="surface-inset flex items-start gap-2.5 border-amber-300/20 bg-amber-300/[0.04] px-4 py-3">
                <span className="font-mono font-bold text-amber-300" aria-hidden="true">↺</span>
                <span>
                  <span className="font-semibold text-white">未通過檢查：</span>草稿退回重寫，再檢查一次。
                </span>
              </li>
              <li className="surface-inset flex items-start gap-2.5 border-amber-300/20 bg-amber-300/[0.04] px-4 py-3">
                <span className="font-mono font-bold text-amber-300" aria-hidden="true">↻</span>
                <span>
                  <span className="font-semibold text-white">API 逾時或限流：</span>自動重試，不必人工重跑。
                </span>
              </li>
            </ul>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3" data-reveal-group>
            {safeguards.map((item) => (
              <article key={item.title} className="surface-card rounded-2xl p-5 md:p-6">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">
                  {item.label}
                </p>
                <h3 className="mt-2 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-slate-300">{item.text}</p>
              </article>
            ))}
          </div>

          <div
            data-reveal
            className="surface-panel mt-4 grid gap-5 rounded-2xl border-emerald-300/25 bg-[linear-gradient(120deg,rgba(110,231,183,0.08),transparent_60%)] p-5 md:p-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-center"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-7">
              <p className="stat-value shrink-0 text-4xl font-black text-emerald-300 md:text-5xl">
                97.1%
              </p>
              <p className="text-[15px] leading-7 text-slate-200">
                的執行成功率，統計範圍為已發布的 128 篇內容；每篇內容的處理時間由 30 分鐘縮短為 2 分鐘。
              </p>
            </div>
            <div className="surface-inset p-4">
              <BarMetric
                label="執行成功率"
                valueText="97.1%"
                percent={97.1}
                accent="emerald"
                secondaryText="已發布 128 篇內容 · 30 分鐘 → 2 分鐘"
              />
            </div>
          </div>
        </section>

        <section id="carousel" className="section-divider py-12 md:py-16">
          <SectionHeader eyebrow="04 · Carousel" title="輪播圖改用 HTML 模板，不再讓影像模型寫字" />

          <div
            className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)]"
            data-reveal-group
          >
            <article className="surface-card rounded-2xl p-5 md:p-6">
              <p className="font-mono text-sm font-semibold uppercase tracking-[0.16em] text-slate-400">
                Before · 影像模型
              </p>
              <h3 className="mt-2 text-lg font-bold text-white">字和版面交給模型畫</h3>
              <ul className="mt-3 grid gap-2 text-[15px] leading-7 text-slate-300">
                <li className="border-l-2 border-white/15 pl-3">中文字會拼錯</li>
                <li className="border-l-2 border-white/15 pl-3">版面會跑位</li>
              </ul>
            </article>

            <article className="surface-card rounded-2xl border-emerald-300/30 bg-emerald-300/[0.05] p-5 md:p-6">
              <p className="font-mono text-sm font-semibold uppercase tracking-[0.16em] text-emerald-300">
                After · HTML 模板
              </p>
              <h3 className="mt-2 text-lg font-bold text-white">文字由模板排版後再輸出成圖</h3>
              <ul className="mt-3 grid gap-2 text-[15px] leading-7 text-slate-200">
                <li className="border-l-2 border-emerald-300/45 pl-3">
                  排查影像模型的文字錯誤後，以 HTML 模板重做 Instagram 輪播圖
                </li>
                <li className="border-l-2 border-emerald-300/45 pl-3">
                  文字與版面錯誤問題獲得解決
                </li>
              </ul>
            </article>

            <div className="surface-panel flex flex-col justify-center rounded-2xl border-amber-300/30 bg-[linear-gradient(150deg,rgba(252,211,77,0.1),rgba(255,255,255,0.03)_60%)] p-5 md:p-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-200/80">
                Render time
              </p>
              <p className="stat-value mt-2 text-5xl font-black text-amber-300">−55%</p>
              <p className="mt-2 text-sm leading-6 text-slate-200">輪播圖渲染時間</p>
            </div>
          </div>
        </section>

        <section id="feedback" className="section-divider py-12 md:py-16">
          <SectionHeader eyebrow="05 · Feedback" title="用數據決定下一輪要改什麼" />

          <div
            className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.5fr)]"
            data-reveal-group
          >
            <ol className="surface-panel grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2">
              {feedbackSteps.map(([title, text], index) => (
                <li key={title} className="bg-[var(--bg-cell)] p-5 md:p-6">
                  <p className="font-mono text-xs font-bold tracking-[0.14em] text-emerald-300">
                    0{index + 1}
                  </p>
                  <h3 className="mt-2 text-base font-bold text-white">{title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-300">{text}</p>
                </li>
              ))}
            </ol>

            <div className="surface-card flex flex-col justify-center rounded-2xl p-5 md:p-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                Threads reach
              </p>
              <p className="stat-value mt-2 text-4xl font-black text-white md:text-5xl">22,761</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                HReasy Threads 帳號 30 天內累積的瀏覽次數
              </p>
            </div>
          </div>
        </section>

        <section id="handover" className="section-divider py-12 md:py-16">
          <SectionHeader eyebrow="06 · Handover" title="做到別人接得下去" />

          <div className="surface-panel mt-6 rounded-2xl p-5 md:p-6" data-reveal>
            <div className="border-l-2 border-emerald-300/50 pl-4">
              <p className="max-w-3xl text-[15px] leading-7 text-slate-200">
                撰寫交接文件，整理憑證到期日、token 更新方式與待辦事項，讓同事可以接手維運整套系統。
              </p>
            </div>
          </div>

          <TagList label="Tech stack" items={techStack} className="mt-8" />
        </section>

        <SubpageFooter next={["llama", "intentQa"]} />
      </div>
    </main>
  );
}
