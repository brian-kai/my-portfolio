"use client";

import { useEffect, useState } from "react";
import Arrow from "./arrow-icon";
import { isExternalHref } from "../lib/ui";
import { categories, type SkillCategory } from "./skill-work-data";
import SmartLink from "./smart-link";

const worksIdFor = (category: SkillCategory) => `skill-works-${category.key.slice(0, 2)}`;

export default function SkillWorkMatrix() {
  // Clicked skill stays selected; hovering with a mouse previews another one.
  const [pinned, setPinned] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const active = hovered ?? pinned;
  // Below lg the cards stack, so each "Used in" list starts collapsed to keep the section short.
  const [expanded, setExpanded] = useState<string[]>([]);
  const toggleWorks = (key: string) =>
    setExpanded((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));

  const matchedCount = pinned
    ? categories.reduce(
        (total, category) => total + category.works.filter((work) => work.skills.includes(pinned)).length,
        0,
      )
    : 0;

  useEffect(() => {
    if (!pinned) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setPinned(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pinned]);

  // Picking a skill answers "where was it used?" in the list at the bottom of its card. On a phone
  // that list is usually below the screen, so bring it into view; nothing moves if it already is.
  useEffect(() => {
    if (!pinned) return;
    const category = categories.find((item) => item.groups.some((group) => group.skills.includes(pinned)));
    const list = category ? document.getElementById(worksIdFor(category)) : null;
    if (!list) return;

    const { top, bottom } = list.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
  }, [pinned]);

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="inline-flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
            <span className="h-px w-4 shrink-0 bg-[rgb(var(--accent)/0.65)]" aria-hidden="true" />
            <span>Skills in use</span>
          </p>
          <h2 className="heading-gradient mt-3 text-2xl font-semibold leading-tight tracking-tight md:text-3xl">Skills &amp; Tools</h2>
          {/* Two lines are reserved on phones, so selecting a skill never pushes the chips down. */}
          <p aria-live="polite" className="mt-3 min-h-12 max-w-2xl text-sm leading-7 text-ink-secondary md:min-h-0 md:text-[15px]">
            {pinned ? (
              <>
                已選取 <span className="font-semibold text-ink">{pinned}</span>，標出{" "}
                <span className="font-semibold tabular-nums text-[rgb(var(--accent-strong))]">{matchedCount}</span> 件相關作品
                <span className="hidden md:inline">（按 Esc 可清除）</span>。
              </>
            ) : (
              "點選任一技術，會標出實際用到它的作品。"
            )}
          </p>
        </div>
        {/* Always laid out (hidden until a skill is picked), so it never pushes the chips down. */}
        <button
          type="button"
          onClick={() => setPinned(null)}
          disabled={!pinned}
          aria-label={pinned ? `清除選取：${pinned}` : undefined}
          className={`btn btn-secondary btn-sm w-fit shrink-0 rounded-xl ${pinned ? "" : "invisible"}`}
        >
          清除選取
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {categories.map((category) => {
          const categorySkills = category.groups.flatMap((group) => group.skills);
          const activeHere = active !== null && categorySkills.includes(active);
          const matchedWorksCount = activeHere
            ? category.works.filter((work) => work.skills.includes(active)).length
            : 0;
          // Picking a skill opens the list so the matching works are visible.
          const worksOpen = expanded.includes(category.key) || activeHere;
          const worksId = worksIdFor(category);

          return (
            <article
              key={category.key}
              data-spotlight
              className={`surface-panel flex h-full flex-col rounded-2xl p-5 transition duration-200 ease-out md:p-6 ${
                activeHere
                  ? "border-[rgb(var(--accent)/0.42)] bg-[linear-gradient(180deg,rgb(var(--accent)/0.055),var(--bg-surface)_55%)]"
                  : ""
              }`}
            >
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
              <p className="mt-1 text-sm text-ink-secondary">{category.description}</p>

              {category.groups.map((group) => (
                <div key={group.label} className="mt-5">
                  <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                    {group.label}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {group.skills.map((skill) => {
                      const isActive = active === skill;
                      return (
                        <button
                          key={skill}
                          type="button"
                          aria-pressed={pinned === skill}
                          onClick={() => setPinned((current) => (current === skill ? null : skill))}
                          onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(skill)}
                          onPointerLeave={(event) => event.pointerType === "mouse" && setHovered(null)}
                          className={`rounded-lg border px-2.5 py-1.5 text-sm font-semibold transition duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent)/0.75)] ${
                            isActive
                              ? "border-[rgb(var(--accent)/0.55)] bg-[rgb(var(--accent)/0.12)] text-ink shadow-[0_0_0_1px_rgb(var(--accent)/0.18)]"
                              : "border-line-subtle bg-elevated text-ink-secondary hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] hover:text-ink"
                          }`}
                        >
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="mt-6 border-t border-line-subtle pt-2 lg:pt-4">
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
                <ul id={worksId} className={`mt-2 scroll-mb-6 lg:block ${worksOpen ? "block" : "hidden"}`}>
                  {category.works.map((work) => {
                    const matched = activeHere && work.skills.includes(active);
                    const dimmed = activeHere && !matched;
                    const external = isExternalHref(work.href);
                    return (
                      <li key={work.title} className="border-b border-dashed border-line-subtle last:border-b-0">
                        <SmartLink
                          href={work.href}
                          className={`flex items-baseline justify-between gap-3 rounded-md py-2.5 text-sm leading-6 transition-colors duration-150 ease-out hover:text-[rgb(var(--accent-strong))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))] ${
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
