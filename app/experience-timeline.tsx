"use client";

import Link from "next/link";
import { useState } from "react";
import Arrow, { arrowFor } from "./arrow-icon";
import MoreOnMobile from "./more-on-mobile";

export const experienceKinds = {
  Work: {
    label: "Work",
    badge: "border-amber-300/35 bg-amber-300/[0.1] text-amber-100",
    dot: "bg-amber-300",
  },
  Research: {
    label: "Research",
    badge: "border-emerald-300/35 bg-emerald-300/[0.1] text-emerald-100",
    dot: "bg-emerald-300",
  },
  Teaching: {
    label: "Teaching",
    badge: "border-sky-300/35 bg-sky-300/[0.1] text-sky-100",
    dot: "bg-sky-300",
  },
  Speaking: {
    label: "Speaking",
    badge: "border-teal-300/35 bg-teal-300/[0.1] text-teal-100",
    dot: "bg-teal-300",
  },
} as const;

export type ExperienceKind = keyof typeof experienceKinds;

export type ExperienceItemData = {
  period: string;
  kind: ExperienceKind;
  title: string;
  org: string;
  description: string;
  href?: string;
  action?: string;
};

type FilterValue = "all" | ExperienceKind;

const filterOptions: { id: FilterValue; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "Work", label: "工作實習" },
  { id: "Research", label: "研究" },
  { id: "Teaching", label: "教學" },
  { id: "Speaking", label: "演講分享" },
];

function ExperienceItem({
  experience,
  first = false,
  last = false,
}: {
  experience: ExperienceItemData;
  first?: boolean;
  last?: boolean;
}) {
  const kind = experienceKinds[experience.kind];

  return (
    <li
      className={`relative grid gap-2.5 pl-7 md:grid-cols-[9.5rem_minmax(0,1fr)] md:gap-8 md:pl-0 ${
        last ? "" : "pb-6 md:pb-7"
      }`}
    >
      {/* Rail segments connect dot-to-dot cleanly without dangling past the first or last node. */}
      {!first ? (
        <span
          className="absolute left-[5px] top-0 h-[15px] w-px bg-white/10 md:left-[10.4rem] md:h-[25px]"
          aria-hidden="true"
        />
      ) : null}
      {!last ? (
        <span
          className="absolute bottom-0 left-[5px] top-[15px] w-px bg-white/10 md:left-[10.4rem] md:top-[25px]"
          aria-hidden="true"
        />
      ) : null}
      <span
        className={`absolute left-0 top-2.5 h-[11px] w-[11px] rounded-full ring-4 ring-[#070b0e] md:left-[calc(10.4rem-5px)] md:top-5 ${kind.dot}`}
        aria-hidden="true"
      />

      <p className="font-mono text-sm font-semibold tabular-nums text-slate-300 md:pt-4 md:text-right">
        {experience.period}
      </p>

      <div className="min-w-0 md:pl-4">
        <div className="surface-card rounded-xl p-4 md:p-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] ${kind.badge}`}
            >
              {kind.label}
            </span>
            <h4 className="text-lg font-bold leading-7 text-white md:text-xl">{experience.title}</h4>
          </div>
          <p className="mt-1.5 text-sm leading-6 text-slate-400">{experience.org}</p>
          <p className="mt-3 max-w-[44em] text-[15px] leading-7 text-slate-300">{experience.description}</p>
          {experience.href && experience.action ? (
            <Link href={experience.href} className="link-arrow mt-3">
              {experience.action} <Arrow kind={arrowFor(experience.href)} />
            </Link>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export default function ExperienceTimeline({ items }: { items: ExperienceItemData[] }) {
  const [selectedKind, setSelectedKind] = useState<FilterValue>("all");

  const filtered = selectedKind === "all" ? items : items.filter((item) => item.kind === selectedKind);

  const countFor = (filter: FilterValue) =>
    filter === "all" ? items.length : items.filter((item) => item.kind === filter).length;

  const recentItems = filtered.slice(0, 4);
  const earlierItems = filtered.slice(4);

  return (
    <div className="mt-12">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
          Work, research &amp; teaching
        </h3>

        <div
          role="group"
          aria-label="篩選工作、研究與教學經歷"
          className="inline-flex w-fit flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1"
        >
          {filterOptions.map((option) => {
            const isActive = selectedKind === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedKind(option.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70 sm:text-sm ${
                  isActive
                    ? "bg-emerald-300/15 text-emerald-200 shadow-[inset_0_0_0_1px_rgba(110,231,183,0.4)]"
                    : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <span>{option.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive ? "text-emerald-300" : "text-slate-400"
                  }`}
                >
                  {countFor(option.id)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedKind === "all" ? (
        <>
          <ol className="relative">
            {recentItems.map((experience, index) => (
              <ExperienceItem
                key={experience.title}
                experience={experience}
                first={index === 0}
                last={earlierItems.length === 0 && index === recentItems.length - 1}
              />
            ))}
          </ol>

          {earlierItems.length > 0 ? (
            <MoreOnMobile
              moreLabel={`顯示較早的 ${earlierItems.length} 項經歷`}
              lessLabel="收合較早的經歷"
            >
              <ol className="relative">
                {earlierItems.map((experience, index) => (
                  <ExperienceItem
                    key={experience.title}
                    experience={experience}
                    last={index === earlierItems.length - 1}
                  />
                ))}
              </ol>
            </MoreOnMobile>
          ) : null}
        </>
      ) : (
        <ol className="relative">
          {filtered.map((experience, index) => (
            <ExperienceItem
              key={experience.title}
              experience={experience}
              first={index === 0}
              last={index === filtered.length - 1}
            />
          ))}
        </ol>
      )}
    </div>
  );
}
