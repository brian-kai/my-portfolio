"use client";

import { useEffect, useState } from "react";
import Arrow from "./arrow-icon";
import { keepTail } from "./components/line-breaks";
import { isExternalHref } from "../lib/ui";
import { categories, defaultSkill, type SkillCategory } from "./skill-work-data";
import SmartLink from "./smart-link";

const worksIdFor = (category: SkillCategory) => `skill-works-${category.key.slice(0, 2)}`;
const categoryOf = (skill: string) =>
  categories.find((category) => category.groups.some((group) => group.skills.includes(skill)));
const worksUsing = (skill: string) =>
  categories.reduce((total, category) => total + category.works.filter((work) => work.skills.includes(skill)).length, 0);

/** The selected skill, and whether the reader chose it (false for the one selected on load). */
type Selection = { skill: typeof defaultSkill; byReader: false } | { skill: string | null; byReader: true };

export default function SkillWorkMatrix() {
  // A clicked skill stays selected; hovering with a mouse previews another one. `defaultSkill` is
  // selected from the first (server) render, so its works are marked without a flash.
  const [selection, setSelection] = useState<Selection>({ skill: defaultSkill, byReader: false });
  const pinned = selection.skill;
  const [hovered, setHovered] = useState<string | null>(null);
  const active = hovered ?? pinned;
  // Below lg the cards stack and each "Used in" list starts collapsed, except the one holding the
  // skill selected on load. Selecting a skill opens its card's list, and the list stays open when
  // the selection moves on: closing it would pull up everything below it, including a chip just
  // tapped in a later card.
  const [expanded, setExpanded] = useState<string[]>(() => {
    const category = categoryOf(defaultSkill);
    return category ? [category.key] : [];
  });
  const toggleWorks = (key: string) =>
    setExpanded((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));

  const select = (skill: string | null) => {
    setSelection({ skill, byReader: true });
    const category = skill ? categoryOf(skill) : undefined;
    if (category) setExpanded((current) => (current.includes(category.key) ? current : [...current, category.key]));
  };

  const matchedCount = pinned ? worksUsing(pinned) : 0;

  useEffect(() => {
    if (!pinned) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // That Esc closes the menu drawer or an image viewer (app/use-dialog.ts). Their listener is
      // added when they open, after this one, so it runs later and its preventDefault() comes too
      // late to see here: leave the selection alone while a modal dialog is open.
      if (document.querySelector('[aria-modal="true"]')) return;
      setSelection({ skill: null, byReader: true });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pinned]);

  // Picking a skill answers "where was it used?" in the list at the bottom of its card. On a phone
  // that list is usually below the screen, so bring it into view; nothing moves if it already is.
  // Only for the reader's own picks: the skill selected on load must never scroll the page.
  useEffect(() => {
    if (!selection.byReader || !selection.skill) return;
    const category = categoryOf(selection.skill);
    const list = category ? document.getElementById(worksIdFor(category)) : null;
    if (!list) return;

    const { top, bottom } = list.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
  }, [selection]);

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
            <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.65)]" aria-hidden="true" />
            <span>Skills in use</span>
          </p>
          <h2 className="heading-gradient mt-3 text-2xl font-semibold leading-tight tracking-tight md:text-3xl">Skills &amp; Tools</h2>
          {/* Two lines are reserved on phones (every wording fits in two from 320px), so a new
              wording never pushes the chips down. */}
          <p aria-live="polite" className="mt-3 min-h-14 max-w-2xl text-sm leading-7 text-ink-secondary md:min-h-0 md:text-[15px]">
            {pinned ? (
              <>
                {selection.byReader ? "" : "示範："}已選取 <span className="font-semibold text-ink">{pinned}</span>，標出{" "}
                <span className="font-semibold tabular-nums text-[rgb(var(--accent-strong))]">{matchedCount}</span> 件
                {/* Only the wording's end is held together (keepTail), so it never takes a third line. */}
                {selection.byReader ? (
                  <span className="whitespace-nowrap">
                    相關作品<span className="hidden md:inline">（按 Esc 可清除）</span>。
                  </span>
                ) : (
                  <>相關作品。{keepTail("點選其他技術標籤即可切換。")}</>
                )}
              </>
            ) : (
              keepTail("點選下方任一技術標籤，即可標出實際用到它的作品。")
            )}
          </p>
        </div>
        {/* Always laid out (hidden until a skill is picked), so it never pushes the chips down. */}
        <button
          type="button"
          onClick={() => select(null)}
          disabled={!pinned}
          aria-label={pinned ? `清除選取：${pinned}` : undefined}
          className={`btn btn-secondary btn-sm w-fit shrink-0 rounded-xl ${pinned ? "" : "invisible"}`}
        >
          清除選取
        </button>
      </div>

      {/* Two to a row from md, the last card across the row. From lg the cards of a row share their
          rows (subgrid): header, chips, "Used in", so the "Used in" dividers line up however the
          chips wrap. */}
      <div className="grid gap-4 md:grid-cols-2 lg:gap-y-0">
        {categories.map((category, index) => {
          const categorySkills = category.groups.flatMap((group) => group.skills);
          const activeHere = active !== null && categorySkills.includes(active);
          const matchedWorksCount = activeHere
            ? category.works.filter((work) => work.skills.includes(active)).length
            : 0;
          const worksOpen = expanded.includes(category.key);
          const worksId = worksIdFor(category);
          // A last card on its own spans the row. From lg the list's rows have no gap (they are the
          // cards' subgrid tracks), so that card, in a row of its own, brings its own gap.
          const spansRow = index === categories.length - 1 && categories.length % 2 === 1;

          return (
            <article
              key={category.key}
              data-spotlight
              className={`surface-panel flex flex-col rounded-2xl p-5 transition duration-200 ease-out md:p-6 lg:row-span-3 lg:p-5 lg:grid lg:grid-rows-subgrid ${
                spansRow ? "md:col-span-2 lg:mt-4" : ""
              } ${
                activeHere
                  ? "border-[rgb(var(--accent)/0.42)] bg-[linear-gradient(180deg,rgb(var(--accent)/0.055),var(--bg-surface)_55%)]"
                  : ""
              }`}
            >
              <div>
                <div className="flex min-h-7 items-center justify-between gap-2">
                  <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                    {category.key}
                  </p>
                  {activeHere && matchedWorksCount > 0 ? (
                    <span className="inline-flex items-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-sm font-semibold tabular-nums text-[rgb(var(--accent-strong))]">
                      {matchedWorksCount} 件相關
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-2 text-xl font-semibold tracking-tight text-ink">{category.title}</h3>
                <p className="mt-1 text-sm text-ink-secondary">{keepTail(category.description)}</p>
              </div>

              {/* The card across the row (Build & Ship) puts its groups side by side from md. */}
              <div className={`mt-5 ${spansRow ? "grid gap-5 md:grid-cols-2 md:gap-x-8" : "flex flex-col gap-5"}`}>
                {category.groups.map((group) => (
                  <div key={group.label}>
                    <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                      {group.label}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-x-1.5 gap-y-2">
                      {group.skills.map((skill) => {
                        const isPinned = pinned === skill;
                        return (
                          <button
                            key={skill}
                            type="button"
                            aria-pressed={isPinned}
                            onClick={() => select(isPinned ? null : skill)}
                            onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(skill)}
                            onPointerLeave={(event) => event.pointerType === "mouse" && setHovered(null)}
                            className={`group/chip inline-flex min-h-8 items-center gap-1 rounded-lg border py-1.5 pl-1.5 pr-2 text-sm font-medium tracking-tight transition duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent)/0.75)] motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 ${
                              isPinned
                                ? "border-[rgb(var(--accent)/0.6)] bg-[rgb(var(--accent)/0.14)] text-ink shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.18),0_0_16px_-6px_rgb(var(--accent)/0.5)]"
                                : "border-line-default bg-elevated text-ink-secondary shadow-[inset_0_1px_0_var(--surface-highlight)] hover:border-[var(--accent-border)] hover:bg-[rgb(var(--accent)/0.06)] hover:text-ink"
                            }`}
                          >
                            {/* Hollow until pressed; it fills, like a radio button, for the selected skill. */}
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 shrink-0 rounded-full border-[1.5px] transition-colors duration-150 ease-out ${
                                isPinned
                                  ? "border-[rgb(var(--accent))] bg-[rgb(var(--accent))] shadow-[0_0_0_3px_rgb(var(--accent)/0.2)]"
                                  : "border-ink-muted group-hover/chip:border-[rgb(var(--accent))]"
                              }`}
                            />
                            {skill}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* From lg every card's list spans the same height (the longest list's), its rows
                  sharing the room, so no card ends in a gap and the lists end on one line. */}
              <div className="mt-6 border-t border-line-subtle pt-2 lg:flex lg:flex-col lg:pt-4">
                <p className="hidden font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted lg:block">
                  Used in
                </p>
                <button
                  type="button"
                  aria-expanded={worksOpen}
                  aria-controls={worksId}
                  onClick={() => toggleWorks(category.key)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent)/0.75)] lg:hidden"
                >
                  <span className="text-sm font-semibold text-ink-secondary">用在 {category.works.length} 件作品</span>
                  <Arrow
                    kind="down"
                    className={`arrow-accent motion-reduce-transform transition-transform duration-150 ease-out ${worksOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <ul id={worksId} className={`mt-2 scroll-mb-6 lg:flex lg:flex-1 lg:flex-col ${worksOpen ? "block" : "hidden"}`}>
                  {category.works.map((work) => {
                    const matched = activeHere && work.skills.includes(active);
                    const dimmed = activeHere && !matched;
                    const external = isExternalHref(work.href);
                    return (
                      <li key={work.title} className="border-b border-dashed border-line-subtle last:border-b-0 lg:flex lg:flex-1 lg:flex-col lg:justify-center">
                        <SmartLink
                          href={work.href}
                          className={`flex items-baseline justify-between gap-3 rounded-md py-2 text-sm leading-6 transition-colors duration-150 ease-out hover:text-[rgb(var(--accent-strong))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))] ${
                            matched
                              ? "rounded-r-lg border-l-2 border-[rgb(var(--accent)/0.8)] bg-[var(--accent-soft)] pl-2.5 pr-2 text-ink"
                              : dimmed
                                ? "text-ink-muted"
                                : "text-ink-secondary"
                          }`}
                        >
                          <span>{work.title}</span>
                          <Arrow kind={external ? "external" : "right"} className="arrow-accent self-center" />
                        </SmartLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
