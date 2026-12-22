import Link from "next/link";
import Arrow from "./arrow-icon";
import BackToTop from "./back-to-top";
import { phrases, words } from "./components/words";
import { detailPages, type DetailPath } from "./detail-pages";
import ResumeButton from "./resume-button";

/** Closing block for detail pages: two related pages, then contact and résumé. Colours follow --accent. */
export default function SubpageFooter({ path }: { path: DetailPath }) {
  return (
    <>
      <section aria-labelledby="keep-exploring" className="section-divider pt-12 md:pt-16">
        <p className="inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
          <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.6)]" aria-hidden="true" />
          <span>Keep exploring</span>
        </p>
        <h2 id="keep-exploring" className="heading-gradient mt-3 text-2xl font-semibold leading-tight tracking-tight md:text-3xl">
          接著看
        </h2>

        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {detailPages[path].next.map((href) => {
            const page = detailPages[href];
            return (
              <li key={href}>
                <Link
                  href={href}
                  className="surface-card-interactive pressable motion-reduce-transform group flex h-full flex-col p-5 md:p-6"
                >
                  <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
                    {page.kind}
                  </span>
                  <span className="mt-2.5 text-lg font-semibold leading-snug tracking-tight text-ink md:text-xl">{words(page.title)}</span>
                  <span className="mt-2 text-sm leading-6 text-ink-secondary">{words(page.note)}</span>
                  <span className="link-arrow mt-auto pt-5">
                    查看 <Arrow />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="surface-panel mt-5 flex flex-col gap-5 rounded-2xl p-5 md:flex-row md:items-center md:justify-between md:p-6">
          <div className="min-w-0">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
              Next step
            </p>
            <p className="text-phrase mt-1.5 text-[15px] leading-7 text-ink">
              {phrases("想進一步了解這段經歷，或有合適的機會？歡迎直接與我聯繫。")}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/#contact" className="btn btn-primary">
              聯絡我
            </Link>
            <ResumeButton className="btn-secondary" />
            <Link href="/" className="btn btn-ghost">
              回首頁 <Arrow />
            </Link>
          </div>
        </div>
      </section>
      <BackToTop />
    </>
  );
}
