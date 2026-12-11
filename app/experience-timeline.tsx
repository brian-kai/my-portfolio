"use client";

import Link from "next/link";
import { useState } from "react";
import Arrow, { arrowFor } from "./arrow-icon";
import DateRange from "./components/date-range";
import { EmptyState } from "./components/ui-feedback";
import FilterChips from "./filter-chips";
import MoreOnMobile from "./more-on-mobile";

export const experienceKinds = {
  Work: {
    label: "Work",
    badge: "border-line-default bg-white/[0.045] text-ink",
    dot: "bg-zinc-300",
  },
  Research: {
    label: "Research",
    badge: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    dot: "bg-emerald-300",
  },
  Teaching: {
    label: "Teaching",
    badge: "border-sky-400/30 bg-sky-400/10 text-sky-200",
    dot: "bg-sky-300",
  },
  Speaking: {
    label: "Speaking",
    badge: "border-teal-400/30 bg-teal-400/10 text-teal-200",
    dot: "bg-teal-300",
  },
  Club: {
    label: "Club",
    badge: "border-orange-400/30 bg-orange-400/10 text-orange-200",
    dot: "bg-orange-300",
  },
} as const;

export type ExperienceKind = keyof typeof experienceKinds;

export type ExperienceItemData = {
  /** "YYYY.MM" or "YYYY.MM–YYYY.MM" (en dash), shown with <DateRange>. */
  period: string;
  kind: ExperienceKind;
  title: string;
  org: string;
  description: string;
  href?: string;
  action?: string;
  /** The entry that carries the most weight: an emerald hairline, a soft tint and a "Featured" label. */
  featured?: boolean;
};

/**
 * The filters show two groups instead of the five kinds; each entry keeps its own kind badge.
 * Every kind belongs to exactly one group, so 全部 = 工作與研究 + 教學與分享:
 * - 工作與研究: Work, Research
 * - 教學與分享: Teaching, Speaking, and Club (the campus-facing roles)
 */
const experienceGroups = {
  Work: "work-research",
  Research: "work-research",
  Teaching: "teaching-sharing",
  Speaking: "teaching-sharing",
  Club: "teaching-sharing",
} as const satisfies Record<ExperienceKind, string>;

type ExperienceGroup = (typeof experienceGroups)[ExperienceKind];

type FilterValue = "all" | ExperienceGroup;

const filterOptions: { id: FilterValue; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "work-research", label: "工作與研究" },
  { id: "teaching-sharing", label: "教學與分享" },
];

const groupOf = (item: ExperienceItemData): ExperienceGroup => experienceGroups[item.kind];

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
          className="absolute left-[5px] top-0 h-[15px] w-px bg-[var(--border-default)] md:left-[10.4rem] md:h-[25px]"
          aria-hidden="true"
        />
      ) : null}
      {!last ? (
        <span
          className="absolute bottom-0 left-[5px] top-[15px] w-px bg-[var(--border-default)] md:left-[10.4rem] md:top-[25px]"
          aria-hidden="true"
        />
      ) : null}
      <span
        className={`absolute left-0 top-2.5 h-[11px] w-[11px] rounded-full ring-4 ring-[var(--bg-canvas)] md:left-[calc(10.4rem-5px)] md:top-5 ${kind.dot}`}
        aria-hidden="true"
      />

      <p className="font-mono text-sm font-medium tabular-nums text-ink-secondary md:pt-4 md:text-right">
        <DateRange value={experience.period} />
      </p>

      <div className="min-w-0 md:pl-4">
        <div
          className={`surface-card rounded-xl p-4 md:p-5 ${
            experience.featured
              ? "border-[rgb(var(--accent)/0.32)] bg-[linear-gradient(150deg,rgb(var(--accent)/0.07),var(--bg-surface)_55%)]"
              : ""
          }`}
        >
          {experience.featured ? (
            <p className="mb-3 flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent))]">
              <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.6)]" aria-hidden="true" />
              Featured
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-[0.16em] ${kind.badge}`}
            >
              {kind.label}
            </span>
            <h4 className="text-lg font-semibold leading-7 tracking-tight text-ink md:text-xl">{experience.title}</h4>
          </div>
          <p className="mt-1.5 text-sm leading-6 text-ink-muted">{experience.org}</p>
          <p className="mt-3 max-w-[44em] text-[15px] leading-7 text-ink-secondary">{experience.description}</p>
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
  const [selectedGroup, setSelectedGroup] = useState<FilterValue>("all");

  const filtered = selectedGroup === "all" ? items : items.filter((item) => groupOf(item) === selectedGroup);

  const recentItems = filtered.slice(0, 4);
  const earlierItems = filtered.slice(4);

  return (
    <div className="mt-12">
      <FilterChips
        heading="Work & activities"
        label="篩選經歷：工作與研究、教學與分享"
        options={filterOptions}
        selected={selectedGroup}
        onSelect={setSelectedGroup}
        items={items}
        kindOf={groupOf}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="目前沒有符合條件的經歷"
          description="可以切換其他篩選分類，或重設回全部經歷。"
          actionLabel={selectedGroup !== "all" ? "顯示全部" : undefined}
          onAction={selectedGroup !== "all" ? () => setSelectedGroup("all") : undefined}
        />
      ) : selectedGroup === "all" ? (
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
