import type { Route } from "next";
import Link from "next/link";
import Arrow, { arrowFor } from "../arrow-icon";
import { words } from "./words";

export type HeroProofItem = {
  label: string;
  value: string;
  detail: string;
  href: Route;
  action: string;
  highlight?: boolean;
};

/** Where the panel's registration marks sit: on its four corners, centred on the 1px border. */
const corners = ["-left-[5px] -top-[5px]", "-right-[5px] -top-[5px]", "-bottom-[5px] -left-[5px]", "-bottom-[5px] -right-[5px]"];

export default function ProofGrid({ items }: { items: HeroProofItem[] }) {
  return (
    <div className="relative">
      {corners.map((position) => (
        <span key={position} aria-hidden="true" className={`proof-crosshair ${position}`} />
      ))}
      <aside aria-labelledby="selected-proof" className="surface-panel overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-line-subtle bg-white/[0.02] px-5 py-3.5">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
            Verified outcomes
          </p>
          <span className="text-sm font-medium text-ink-secondary">點擊看證據</span>
        </div>
        <ul className="grid grid-cols-2 gap-px bg-white/[0.08]">
          {items.map((proof) => (
            <li key={proof.label} className="bg-cell">
              <Link
                href={proof.href}
                data-tone={proof.highlight ? "amber" : undefined}
                className="proof-cell group flex h-full flex-col p-3.5 min-[360px]:p-4 sm:p-5 md:p-6"
              >
                <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                  {proof.label}
                </span>
                {/* Sized so "Best Paper" stays on one line in 320px cells and in the right column at 1024px. */}
                <span
                  className={`stat-value mt-2.5 text-xl font-semibold leading-tight tracking-tight tabular-nums min-[380px]:text-2xl sm:text-3xl md:text-[2.1rem] ${
                    proof.highlight ? "text-amber-300" : "text-ink"
                  }`}
                >
                  {proof.value}
                </span>
                <span className="mt-2 text-sm leading-6 text-ink-secondary">{words(proof.detail)}</span>
                <span className="link-arrow mt-auto pt-3">
                  {proof.action} <Arrow kind={arrowFor(proof.href)} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
