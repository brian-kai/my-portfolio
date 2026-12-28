"use client";

import type { Route } from "next";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useReducer, type ReactNode } from "react";
import { nextView, type ExperienceGroup, type TimelineView } from "../lib/timeline";
import Arrow, { arrowFor } from "./arrow-icon";
import DateRange from "./components/date-range";
import { joined } from "./components/line-breaks";

const experienceKinds = {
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

type ExperienceKind = keyof typeof experienceKinds;

export type ExperienceItemData = {
  /** "YYYY.MM" or "YYYY.MM–YYYY.MM" (en dash), shown with <DateRange>. */
  period: string;
  kind: ExperienceKind;
  title: string;
  /** The title with its line breaks set on the server, for one too long for a line on a phone. */
  heading?: ReactNode;
  /** The organisation, or (without a `term`) a node with its line breaks set on the server, as in `description`. */
  org: ReactNode;
  /** A term or school year after the organisation ("114-1 學期"), set after a bar that never starts or ends a line. */
  term?: string;
  /** A node, its line breaks set on the server (app/components/words.tsx). */
  description: ReactNode;
  href?: Route;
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
} as const satisfies Record<ExperienceKind, ExperienceGroup>;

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
 * visible by default: the Skills section links that project's work to #experience. The entries left
 * over are teaching and club roles, which is what the button calls them.
 */
const COLLAPSED_COUNT = 4;

/** An entry's columns (the date, then from md the card); the toggle uses them to line up with the cards. */
const rowColumns = "grid gap-2.5 pl-7 md:grid-cols-[9.5rem_minmax(0,1fr)] md:gap-8 md:pl-0";

/**
 * An organisation too long for its line breaks after the university's name (逢甲大學 / 工業工程與系統
 * 管理學系), not inside the department's. Each part keeps its own first line unindented.
 */
function orgName(org: ReactNode): ReactNode {
  if (typeof org !== "string") return org;
  const cut = org.indexOf("大學") + 2;
  if (cut < 2 || cut >= org.length) return org;
  return (
    <>
      <span className="inline-block indent-0">{org.slice(0, cut)}</span>
      <span className="inline-block indent-0">{org.slice(cut)}</span>
    </>
  );
}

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
    <li hidden={hidden} className={`relative ${rowColumns} ${last ? "" : "pb-5 md:pb-6"}`}>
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
            <p className="eyebrow mb-3 flex">Featured</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span
              className={`mono-label rounded-md border px-2 py-0.5 ${kind.badge}`}
            >
              {kind.label}
            </span>
            <h4 className="card-title leading-7 md:text-xl">{experience.heading ?? experience.title}</h4>
          </div>
          {/* A term moves down whole after a long organisation, its bar hidden at the start of the line. */}
          <p className="mt-1.5 text-sm leading-6 text-ink-muted">
            {experience.term ? joined([orgName(experience.org), experience.term], "[--separator-width:1em]", "｜") : experience.org}
          </p>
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

// Client-side Back remounts this module's component in the same document. A reload
// gets a fresh module and the same folded first render as SSR. Only effects write here.
let rememberedView: TimelineView = { group: "all", expanded: false };

export default function ExperienceTimeline({ items }: { items: ExperienceItemData[] }) {
  const [view, dispatch] = useReducer(nextView, rememberedView);
  const { group: selectedGroup, expanded } = view;
  const listId = useId();

  useEffect(() => {
    rememberedView = view;
  }, [view]);

  const toggleRef = useRef<HTMLButtonElement>(null);
  /** Set by 收合, so the effect below acts on that update only. */
  const collapsedByReader = useRef(false);

  const filtered = selectedGroup === "all" ? items : items.filter((item) => groupOf(item) === selectedGroup);

  // Only 全部 folds; each group is short enough to show whole. Folded entries are rendered with
  // `hidden` rather than left out, so every entry is in the server-rendered HTML.
  const collapsible = selectedGroup === "all" && filtered.length > COLLAPSED_COUNT;
  const shownCount = collapsible && !expanded ? COLLAPSED_COUNT : filtered.length;

  const toggle = () => {
    collapsedByReader.current = expanded;
    dispatch("toggle");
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
    <div className="mt-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="mono-label">Work &amp; activities</h3>
        <div role="group" aria-label="篩選經歷：工作與研究、教學與分享" className="segments">
          {filterOptions.map((option) => {
            const isActive = selectedGroup === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => dispatch(option.id)}
                className="segment"
              >
                <span>{option.label}</span>
                <span className={`font-mono text-xs font-medium tabular-nums ${isActive ? "text-accent-strong" : "text-ink-muted"}`}>
                  {option.id === "all" ? items.length : items.filter((item) => groupOf(item) === option.id).length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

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
        <div className={`${rowColumns} mt-5 md:mt-6`}>
          <div className="md:col-start-2 md:pl-4">
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={expanded}
              aria-controls={listId}
              onClick={toggle}
              className="btn btn-secondary w-full rounded-xl px-3 py-2 md:w-auto md:px-5"
            >
              {expanded ? (
                "收合"
              ) : (
                // On a phone too narrow for both, the total moves down whole.
                <span>
                  <span className="inline-block">{`展開其餘 ${filtered.length - COLLAPSED_COUNT} 項教學與活動經歷`}</span>
                  <span className="inline-block">{`（共 ${filtered.length} 項）`}</span>
                </span>
              )}
              <Arrow kind="down" className={`transition-transform duration-150 ease-out ${expanded ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
