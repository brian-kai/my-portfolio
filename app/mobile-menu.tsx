"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Arrow from "./arrow-icon";
import { scrollToSection } from "./scroll-to-section";
import { resumeHref } from "./site-config";

type NavItem = {
  label: string;
  href: string;
};

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

type MobileMenuProps = {
  items: NavItem[];
  /** Width at which the inline nav takes over and this menu disappears. */
  breakpoint?: "md" | "lg";
  /** Heading shown at the top of the drawer. */
  title?: string;
  /** Optional back destination shown inside the drawer on subpages. */
  backHref?: string;
  /** Label for the back link inside the drawer (rendered as "← {backLabel}"). */
  backLabel?: string;
};

function findActiveSection(items: NavItem[]): string | null {
  const sections = items
    .map((item) => ({
      href: item.href,
      element: item.href.startsWith("#") ? document.querySelector<HTMLElement>(item.href) : null,
    }))
    .filter(
      (section): section is { href: string; element: HTMLElement } =>
        Boolean(section.element),
    );

  if (sections.length === 0) {
    return null;
  }

  const documentHeight = document.documentElement.scrollHeight;
  const viewportBottom = window.scrollY + window.innerHeight;
  if (viewportBottom >= documentHeight - 24) {
    return sections[sections.length - 1].href;
  }

  const threshold = window.innerHeight * 0.35;
  let current: string | null = null;
  for (const section of sections) {
    if (section.element.getBoundingClientRect().top <= threshold) {
      current = section.href;
    }
  }

  return current;
}

export default function MobileMenu({
  items,
  breakpoint = "lg",
  title = "Menu",
  backHref,
  backLabel,
}: MobileMenuProps) {
  const hiddenFrom = breakpoint === "lg" ? "lg:hidden" : "md:hidden";
  const [isOpen, setIsOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const triggerElement = triggerRef.current;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => closeButtonRef.current?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusableElements = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ??
          [],
      ).filter((element) => !element.hasAttribute("disabled"));

      if (focusableElements.length === 0) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
      if (triggerElement?.isConnected) {
        triggerElement.focus();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const mediaQuery = window.matchMedia(
      breakpoint === "lg" ? "(min-width: 1024px)" : "(min-width: 768px)",
    );

    const handleBreakpointChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsOpen(false);
      }
    };

    mediaQuery.addEventListener("change", handleBreakpointChange);
    return () => {
      mediaQuery.removeEventListener("change", handleBreakpointChange);
    };
  }, [breakpoint, isOpen]);

  const openMenu = () => {
    setActiveHref(findActiveSection(items));
    setIsOpen(true);
  };

  const goToSection = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    event.preventDefault();
    setActiveHref(href);
    setIsOpen(false);
    scrollToSection(href);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="開啟導覽選單"
        aria-expanded={isOpen}
        onClick={openMenu}
        className={`btn btn-secondary btn-icon shrink-0 rounded-xl ${hiddenFrom}`}
      >
        <span className="flex flex-col gap-1.5" aria-hidden="true">
          <span className="block h-0.5 w-5 rounded bg-current" />
          <span className="block h-0.5 w-5 rounded bg-current" />
          <span className="block h-0.5 w-5 rounded bg-current" />
        </span>
      </button>

      {isOpen ? (
        <div className={`z-menu fixed inset-0 h-dvh ${hiddenFrom}`}>
          <button
            type="button"
            aria-label="關閉導覽選單"
            className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setIsOpen(false)}
          />

          <aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="導覽選單"
            className="drawer-panel absolute bottom-3 left-3 top-3 flex w-72 max-w-[calc(100vw-1.5rem)] flex-col overflow-y-auto rounded-2xl border border-white/12 bg-[#0a1014]/96 p-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[rgb(var(--accent))]">
                {title}
              </p>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="關閉導覽選單"
                onClick={() => setIsOpen(false)}
                className="btn btn-secondary btn-icon rounded-xl text-xl leading-none"
              >
                &times;
              </button>
            </div>

            <nav aria-label="章節導覽" className="my-5 grid gap-1.5">
              {items.map((item) => {
                const isActive = activeHref === item.href;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "true" : undefined}
                    onClick={(event) => goToSection(event, item.href)}
                    className={`pressable-subtle flex items-center justify-between rounded-xl px-3.5 py-2.5 text-base font-medium transition ${
                      isActive
                        ? "bg-[rgb(var(--accent)/0.14)] text-white ring-1 ring-inset ring-[rgb(var(--accent)/0.4)]"
                        : "text-slate-200 hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[rgb(var(--accent))]"
                      />
                    ) : null}
                  </a>
                );
              })}
            </nav>

            {/* The bar has no room for Resume on every page at this width, so it is always here. */}
            <div className="mt-auto flex flex-col gap-2.5 border-t border-white/10 pt-4">
              {backHref ? (
                <Link
                  href={backHref}
                  onClick={() => setIsOpen(false)}
                  className="btn btn-secondary w-full rounded-xl"
                >
                  ← {backLabel ?? "Back"}
                </Link>
              ) : null}
              <a
                href={resumeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary w-full rounded-xl"
              >
                Resume <Arrow kind="external" />
              </a>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
