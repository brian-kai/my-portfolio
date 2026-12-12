"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Arrow, { arrowFor } from "./arrow-icon";
import DateRange from "./components/date-range";
import { EmptyState } from "./components/ui-feedback";
import FilterChips from "./filter-chips";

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

/**
 * Entries 全部 shows before the reader expands it. The list is newest first, and the first four
 * include the featured internship (AI 工作流程研究實習生) and 國科會研究計畫助理, which must stay
 * visible by default: the Skills section links that project's work to #experience.
 */
const COLLAPSED_COUNT = 4;

/** An entry's columns (the date, then from md the card); the toggle uses them to line up with the cards. */
const rowColumns = "grid gap-2.5 pl-7 md:grid-cols-[9.5rem_minmax(0,1fr)] md:gap-8 md:pl-0";

function ExperienceItem({
  experience,
  first = false,
  last = false,
  hidden = false,
}: {
  experience: ExperienceItemData;
  first?: boolean;
  /** Ends the visible list: no rail segment below its dot and no gap after it. */
  last?: boolean;
  /** Folded away: still in the HTML, but out of layout, the accessibility tree and the tab order. */
  hidden?: boolean;
}) {
  const kind = experienceKinds[experience.kind];

  return (
    <li hidden={hidden} className={`relative ${rowColumns} ${last ? "" : "pb-6 md:pb-7"}`}>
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

/**
 * The view (filter and 展開全部) the reader leaves the timeline in, kept for the rest of the visit.
 * Back from a page an entry links to mounts the timeline afresh, and without this it would come
 * back on 全部, folded: the browser restores the scroll position, but the entry the reader
 * followed would be hidden and another part of the page would sit there. The view is read only
 * when the timeline mounts after a client-side navigation, in that mount's first render, so the
 * restored position lands on the same entries; on a page load the first render is hydration and
 * must match the server's 全部, folded.
 */
const VIEW_KEY = "experience-timeline-view";
let mountedInThisDocument = false;

type TimelineView = { group: FilterValue; expanded: boolean };

function rememberedView(): TimelineView | null {
  if (!mountedInThisDocument) return null;
  try {
    const view: Partial<TimelineView> | null = JSON.parse(window.sessionStorage.getItem(VIEW_KEY) ?? "null");
    if (view && filterOptions.some((option) => option.id === view.group) && typeof view.expanded === "boolean") {
      return { group: view.group as FilterValue, expanded: view.expanded };
    }
  } catch {
    // Storage blocked or unreadable: the default view.
  }
  return null;
}

export default function ExperienceTimeline({ items }: { items: ExperienceItemData[] }) {
  const [remembered] = useState(rememberedView);
  const [selectedGroup, setSelectedGroup] = useState<FilterValue>(remembered?.group ?? "all");
  const [expanded, setExpanded] = useState(remembered?.expanded ?? false);
  const listId = useId();

  // Keep the view for a later mount in this visit (VIEW_KEY). It also runs on the first mount, so a
  // page load replaces whatever an earlier visit in this tab left.
  useEffect(() => {
    mountedInThisDocument = true;
    try {
      window.sessionStorage.setItem(VIEW_KEY, JSON.stringify({ group: selectedGroup, expanded } satisfies TimelineView));
    } catch {
      // Without storage, Back returns to the default view.
    }
  }, [selectedGroup, expanded]);
  const toggleRef = useRef<HTMLButtonElement>(null);
  /** Set by 收合, so the effect below acts on that update only. */
  const collapsedByReader = useRef(false);

  const filtered = selectedGroup === "all" ? items : items.filter((item) => groupOf(item) === selectedGroup);

  // Only 全部 folds; each group is short enough to show whole. Folded entries are rendered with
  // `hidden` rather than left out, so every entry is in the server-rendered HTML.
  const collapsible = selectedGroup === "all" && filtered.length > COLLAPSED_COUNT;
  const shownCount = collapsible && !expanded ? COLLAPSED_COUNT : filtered.length;

  // A new filter starts folded.
  const selectGroup = (group: FilterValue) => {
    if (group === selectedGroup) return;
    setSelectedGroup(group);
    setExpanded(false);
  };

  const toggle = () => {
    collapsedByReader.current = expanded;
    setExpanded(!expanded);
  };

  // 收合 takes the entries above the button out of the page, which can carry the button off screen
  // or under the fixed nav. Bring it back before the frame is painted, without smooth scrolling,
  // so the reader stays at the button they pressed (which keeps focus).
  useLayoutEffect(() => {
    if (!collapsedByReader.current) return;
    collapsedByReader.current = false;
    const button = toggleRef.current;
    if (!button) return;
    const { top, bottom } = button.getBoundingClientRect();
    // The nav's clearance: the scroll-padding-top that scrollIntoView() honours too.
    const navClearance = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    if (top < navClearance || bottom > window.innerHeight) button.scrollIntoView({ block: "nearest" });
  }, [expanded]);

  return (
    <div className="mt-12">
      <FilterChips
        heading="Work & activities"
        label="篩選經歷：工作與研究、教學與分享"
        options={filterOptions}
        selected={selectedGroup}
        onSelect={selectGroup}
        items={items}
        kindOf={groupOf}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="目前沒有符合條件的經歷"
          description="可以切換其他篩選分類，或重設回全部經歷。"
          actionLabel={selectedGroup !== "all" ? "顯示全部" : undefined}
          onAction={selectedGroup !== "all" ? () => selectGroup("all") : undefined}
        />
      ) : (
        <>
          <ol id={listId} className="relative">
            {filtered.map((experience, index) => (
              <ExperienceItem
                key={experience.title}
                experience={experience}
                first={index === 0}
                last={index === shownCount - 1}
                hidden={index >= shownCount}
              />
            ))}
          </ol>

          {collapsible ? (
            // In the cards' column (as wide as the cards on phones, its own width from md), so it
            // reads as the end of the timeline, not a page-wide bar.
            <div className={`${rowColumns} mt-6 md:mt-7`}>
              <div className="md:col-start-2 md:pl-4">
                <button
                  ref={toggleRef}
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={listId}
                  onClick={toggle}
                  className="btn btn-secondary w-full rounded-xl md:w-auto"
                >
                  {expanded ? "收合" : `展開全部（${filtered.length} 項）`}
                  <Arrow kind="down" className={`transition-transform duration-150 ease-out ${expanded ? "rotate-180" : ""}`} />
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
