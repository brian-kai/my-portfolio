"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Arrow from "./arrow-icon";
import { findActiveSection, scrollToSection } from "./scroll-to-section";
import { resumeHref } from "./site-config";
import { useDialog } from "./use-dialog";

type NavItem = {
  label: string;
  href: string;
};

type MobileMenuProps = {
  items: NavItem[];
  /** Heading shown at the top of the drawer. */
  title?: string;
  /** Optional back destination shown inside the drawer on subpages. */
  backHref?: string;
  /** Label for the back link inside the drawer (rendered as "← {backLabel}"). */
  backLabel?: string;
};

export default function MobileMenu({
  items,
  title = "Menu",
  backHref,
  backLabel,
}: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => setIsOpen(false), []);
  useDialog({ open: isOpen, dialog: panelRef, initialFocus: closeButtonRef, returnFocus: triggerRef, onClose: close });

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    // From lg up the inline nav (ActiveSectionNav), or on the homepage its sidebar (SideNav), takes over.
    const mediaQuery = window.matchMedia("(min-width: 1024px)");

    const handleBreakpointChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsOpen(false);
      }
    };

    mediaQuery.addEventListener("change", handleBreakpointChange);
    return () => {
      mediaQuery.removeEventListener("change", handleBreakpointChange);
    };
  }, [isOpen]);

  const openMenu = () => {
    setActiveHref(findActiveSection(items.map((item) => item.href)));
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
        className="btn btn-secondary btn-icon shrink-0 lg:hidden"
      >
        <span className="flex flex-col gap-1.5" aria-hidden="true">
          <span className="block h-0.5 w-4 rounded-full bg-current" />
          <span className="block h-0.5 w-4 rounded-full bg-current" />
          <span className="block h-0.5 w-4 rounded-full bg-current" />
        </span>
      </button>

      {isOpen ? (
        <div className="z-menu fixed inset-0 h-dvh lg:hidden">
          <button
            type="button"
            aria-label="關閉導覽選單"
            className="absolute inset-0 bg-[var(--bg-overlay)] backdrop-blur-xs"
            onClick={() => setIsOpen(false)}
          />

          <aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="導覽選單"
            className="drawer-panel absolute bottom-3 left-3 top-3 flex w-72 max-w-[calc(100vw-1.5rem)] flex-col overflow-y-auto rounded-2xl border border-line-default bg-surface/95 p-5 shadow-[var(--shadow-modal)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-line-subtle pb-4">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[rgb(var(--accent)/0.92)]">
                {title}
              </p>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="關閉導覽選單"
                onClick={() => setIsOpen(false)}
                className="btn btn-secondary btn-icon"
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
                  <path d="M5 5l10 10M15 5 5 15" />
                </svg>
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
                    className={`pressable-subtle flex items-center justify-between rounded-lg px-3.5 py-2.5 text-base font-medium transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))] ${
                      isActive
                        ? "bg-[rgb(var(--accent)/0.1)] text-ink ring-1 ring-inset ring-[rgb(var(--accent)/0.26)]"
                        : "text-ink-secondary hover:bg-surface-hover hover:text-ink"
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
            <div className="mt-auto flex flex-col gap-2.5 border-t border-line-subtle pt-4">
              {backHref ? (
                <Link
                  href={backHref}
                  onClick={() => setIsOpen(false)}
                  className="btn btn-secondary w-full"
                >
                  ← {backLabel ?? "Back"}
                </Link>
              ) : null}
              <a
                href={resumeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary w-full"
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
