import type { Metadata, Route } from "next";
import Link from "next/link";
import Arrow from "./arrow-icon";
import { words } from "./components/words";
import StatusPage from "./status-page";

export const metadata: Metadata = {
  title: "找不到頁面",
};

// Where a lost visitor most likely wanted to go.
const destinations: { href: Route; label: string; note: string }[] = [
  { href: "/#projects", label: "Projects", note: "LLM 微調、研究論文與 AI 自動化專案" },
  { href: "/#experience", label: "Experience", note: "學歷、實習、助教經歷與證照" },
  { href: "/#skills", label: "Skills", note: "技術與實際用到它的作品" },
  { href: "/#contact", label: "Contact", note: "Email、LinkedIn 與履歷" },
];

/** Shown for every unmatched URL; keeps the site's nav and offers the main ways back in. */
export default function NotFound() {
  return (
    <StatusPage>
      <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
        Error 404
      </p>
      <h1 className="heading-gradient mt-4 text-3xl font-semibold leading-[1.16] tracking-tight md:text-5xl">
        找不到這個頁面
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-[1.8] text-ink-secondary md:text-lg">
        {words("網址可能打錯了，或是這個頁面已經搬家。可以回到首頁，或從下面的入口繼續看。")}
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link href="/" className="btn btn-primary btn-lg rounded-xl">
          回首頁
        </Link>
        <Link href="/#projects" className="btn btn-secondary btn-lg rounded-xl">
          看作品 <Arrow />
        </Link>
      </div>

      <ul className="mt-10 grid gap-3 sm:grid-cols-2">
        {destinations.map((destination, index) => (
          <li key={destination.href}>
            <Link
              href={destination.href}
              className="surface-card-interactive pressable motion-reduce-transform group flex h-full items-center justify-between gap-4 rounded-xl px-5 py-4"
            >
              <span className="min-w-0">
                <span className="block font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                  0{index + 1}
                </span>
                <span className="mt-1 block text-base font-semibold tracking-tight text-ink">{destination.label}</span>
                <span className="mt-0.5 block text-sm leading-6 text-ink-secondary">{words(destination.note)}</span>
              </span>
              <Arrow className="arrow-accent shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </StatusPage>
  );
}
