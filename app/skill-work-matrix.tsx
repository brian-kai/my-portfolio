"use client";

import { useEffect, useReducer, type ReactNode } from "react";
import Arrow from "./arrow-icon";
import { cardOf, firstSkillView, markedSkill, nextSkillView, worksUsing, type SkillAction, type SkillView } from "../lib/skills";
import { isExternalHref } from "../lib/ui";
import { categories, defaultSkill, type SkillCategory } from "./skill-work-data";
import SmartLink from "./smart-link";

const worksIdFor = (category: SkillCategory) => `skill-works-${category.key.slice(0, 2)}`;
const nextView = (view: SkillView, action: SkillAction) => nextSkillView(categories, view, action);

/** `wrapped` has each of `matrixTexts` with its line breaks, which are set on the server (app/components/words.tsx). */
export default function SkillWorkMatrix({ wrapped }: { wrapped: Record<string, ReactNode> }) {
  // `defaultSkill` is selected from the first (server) render, so its works are marked without a flash.
  const [view, act] = useReducer(nextView, firstSkillView(categories, defaultSkill));
  const { selected, byReader } = view;
  const marked = markedSkill(view);
  const selectedCount = selected ? worksUsing(selected, ...categories).length : 0;

  useEffect(() => {
    if (!marked) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // The Escape that ends an input method's composition is not the page's.
      if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return;
      // That Esc closes the menu drawer or an image viewer (app/use-dialog.ts). Their listener is
      // added when they open, after this one, so it runs later and its preventDefault() comes too
      // late to see here: leave the selection alone while a modal dialog is open.
      if (document.querySelector('[aria-modal="true"]')) return;
      act("clear");
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [marked]);

  // Picking a skill answers "where was it used?" in the list at the bottom of its card. On a phone
  // that list is usually below the screen, so bring it into view; nothing moves if it already is.
  // Only for the reader's own picks: the skill selected on load must never scroll the page.
  useEffect(() => {
    if (!byReader || !selected) return;
    const category = cardOf(categories, selected);
    const list = category ? document.getElementById(worksIdFor(category)) : null;
    if (!list) return;

    const navClearance = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const { top, bottom } = list.getBoundingClientRect();
    if (top >= navClearance && bottom <= window.innerHeight) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
  }, [selected, byReader]);

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Skills in use</p>
          <h2 className="section-title mt-3">Skills &amp; Tools</h2>
          {/* Two lines are reserved on phones (every skill fits in two from 320px), so a new wording
              never pushes the chips down. The first line is filled (not evened out, as in other text), to
              keep the count beside its skill, and what to do next moves down whole; the dot before that lies
              in the room after the bracket or, at the start of a line, left of the paragraph, cut off. */}
          <p aria-live="polite" className="mt-3 min-h-14 max-w-2xl overflow-hidden text-wrap! text-sm leading-7 text-ink-secondary md:min-h-0 md:text-[15px]">
            {selected ? (
              <>
                目前篩選：<span className="font-semibold text-ink">{selected}</span>
                <span className="whitespace-nowrap pr-[0.5em]">
                  （<span className="font-semibold tabular-nums text-accent-strong">{selectedCount}</span> 件相關作品）
                </span>
                <span className="relative inline-block">
                  <span className="absolute right-full whitespace-pre">· </span>點擊標籤切換
                </span>
              </>
            ) : (
              "尚未篩選 · 點擊標籤查看相關作品"
            )}
          </p>
        </div>
        {/* Always laid out (hidden until a skill is picked), so it never pushes the chips down. */}
        <button
          type="button"
          onClick={() => act("clear")}
          disabled={!selected}
          aria-label={selected ? `清除選取：${selected}` : undefined}
          className={`btn btn-secondary btn-sm w-fit shrink-0 rounded-xl ${selected ? "" : "invisible"}`}
        >
          清除選取
        </button>
      </div>

      {/* Two to a row from md, the last card across the row. From lg the cards of a row share their
          rows (subgrid): header, chips, "Used in", so the "Used in" dividers line up however the
          chips wrap. */}
      <div className="grid gap-4 md:grid-cols-2 lg:gap-y-0">
        {categories.map((category, index) => {
          const markedWorks = marked ? worksUsing(marked, category) : [];
          const activeHere = markedWorks.length > 0;
          const worksOpen = view.open.includes(category.key);
          const worksId = worksIdFor(category);
          // A last card on its own spans the row. From lg the list's rows have no gap (they are the
          // cards' subgrid tracks), so that card, in a row of its own, brings its own gap.
          const spansRow = index === categories.length - 1 && categories.length % 2 === 1;

          return (
            <article
              key={category.key}
              data-spotlight
              className={`surface-panel flex flex-col p-5 transition duration-200 ease-out md:p-6 lg:row-span-3 lg:p-5 lg:grid lg:grid-rows-subgrid ${
                spansRow ? "md:col-span-2 lg:mt-4" : ""
              } ${
                activeHere
                  ? "border-[rgb(var(--accent)/0.42)] bg-[linear-gradient(180deg,rgb(var(--accent)/0.055),var(--bg-surface)_55%)]"
                  : ""
              }`}
            >
              <div>
                <div className="flex min-h-7 items-center justify-between gap-2">
                  <p className="mono-label">{category.key}</p>
                  {activeHere ? (
                    <span className="inline-flex items-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-sm font-semibold tabular-nums text-accent-strong">
                      {markedWorks.length} 件相關
                    </span>
                  ) : null}
                </div>
                <h3 className="card-title mt-2 text-xl">{category.title}</h3>
                <p className="mt-1 text-sm text-ink-secondary">{wrapped[category.description]}</p>
              </div>

              {/* The card across the row (Build & Ship) puts its groups side by side from md. */}
              <div className={`mt-5 ${spansRow ? "grid gap-5 md:grid-cols-2 md:gap-x-8" : "flex flex-col gap-5"}`}>
                {category.groups.map((group) => (
                  <div key={group.label}>
                    <p className="mono-label">{group.label}</p>
                    <div className="mt-2.5 flex flex-wrap gap-x-1.5 gap-y-2">
                      {group.skills.map((skill) => {
                        const isSelected = selected === skill;
                        return (
                          <button
                            key={skill}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => act({ press: skill })}
                            onPointerEnter={(event) => event.pointerType === "mouse" && act({ preview: skill })}
                            onPointerLeave={(event) => event.pointerType === "mouse" && act({ preview: null })}
                            className={`group/chip inline-flex min-h-8 items-center gap-1 rounded-lg border py-1.5 pl-1.5 pr-2 text-sm font-medium tracking-tight transition duration-150 ease-out motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 ${
                              isSelected
                                ? "border-[rgb(var(--accent)/0.6)] bg-[rgb(var(--accent)/0.14)] text-ink shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.18),0_0_16px_-6px_rgb(var(--accent)/0.5)]"
                                : "border-line-default bg-elevated text-ink-secondary shadow-[inset_0_1px_0_var(--surface-highlight)] hover:border-[var(--accent-border)] hover:bg-[rgb(var(--accent)/0.06)] hover:text-ink"
                            }`}
                          >
                            {/* Hollow until pressed; it fills, like a radio button, for the selected skill. */}
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 shrink-0 rounded-full border-[1.5px] transition-colors duration-150 ease-out ${
                                isSelected
                                  ? "border-accent bg-accent shadow-[0_0_0_3px_rgb(var(--accent)/0.2)]"
                                  : "border-ink-muted group-hover/chip:border-accent"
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
                <p className="mono-label hidden lg:block">Used in</p>
                <button
                  type="button"
                  aria-expanded={worksOpen}
                  aria-controls={worksId}
                  onClick={() => act({ toggleList: category.key })}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left transition-colors duration-150 ease-out lg:hidden"
                >
                  <span className="text-sm font-semibold text-ink-secondary">用在 {category.works.length} 件作品</span>
                  <Arrow
                    kind="down"
                    className={`text-accent transition-transform duration-150 ease-out ${worksOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <ul id={worksId} className={`mt-2 scroll-mb-6 lg:flex lg:flex-1 lg:flex-col ${worksOpen ? "block" : "hidden"}`}>
                  {category.works.map((work) => {
                    const matched = markedWorks.includes(work);
                    const external = isExternalHref(work.href);
                    return (
                      <li key={work.title} className="border-b border-dashed border-line-subtle last:border-b-0 lg:flex lg:flex-1 lg:flex-col lg:justify-center">
                        <SmartLink
                          href={work.href}
                          className={`flex items-baseline justify-between gap-3 rounded-md py-2 text-sm leading-6 transition-colors duration-150 ease-out hover:text-accent-strong ${
                            matched
                              ? "rounded-r-lg border-l-2 border-[rgb(var(--accent)/0.8)] bg-[var(--accent-soft)] pl-2.5 pr-2 text-ink"
                              : activeHere
                                ? "text-ink-muted"
                                : "text-ink-secondary"
                          }`}
                        >
                          <span>{wrapped[work.title]}</span>
                          <Arrow kind={external ? "external" : "right"} className="text-accent self-center" />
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
