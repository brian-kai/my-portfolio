"use client";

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
};

export default function MobileMenu({ items, breakpoint = "lg", title = "Menu" }: MobileMenuProps) {
  const hiddenFrom = breakpoint === "lg" ? "lg:hidden" : "md:hidden";
  const [isOpen, setIsOpen] = useState(false);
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
      triggerElement?.focus();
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

  const goToSection = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    event.preventDefault();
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
        onClick={() => setIsOpen(true)}
        className={`btn btn-secondary btn-icon shrink-0 ${hiddenFrom}`}
      >
        <span className="flex flex-col gap-1.5" aria-hidden="true">
          <span className="block h-0.5 w-5 rounded bg-current" />
          <span className="block h-0.5 w-5 rounded bg-current" />
          <span className="block h-0.5 w-5 rounded bg-current" />
        </span>
      </button>

      {isOpen ? (
        <div className={`z-menu fixed inset-0 ${hiddenFrom}`}>
          <button
            type="button"
            aria-label="關閉導覽選單"
            className="absolute inset-0 bg-black/65"
            onClick={() => setIsOpen(false)}
          />

          <aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="導覽選單"
            className="drawer-panel absolute left-0 top-0 flex w-72 max-w-[82vw] flex-col overflow-y-auto border-r border-white/10 bg-[#0a1014] p-6 shadow-2xl shadow-black/40"
            style={{ height: "100dvh", minHeight: "100dvh" }}
          >
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[rgb(var(--accent))]">
                {title}
              </p>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="關閉導覽選單"
                onClick={() => setIsOpen(false)}
                className="btn btn-secondary btn-icon text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <nav className="mb-8 mt-8 grid gap-2">
              {items.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(event) => goToSection(event, item.href)}
                  className="pressable-subtle rounded-lg px-3 py-3 text-base font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* The bar has no room for Resume on every page at this width, so it is always here. */}
            <a
              href={resumeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary mt-auto w-full"
            >
              Resume <Arrow kind="external" />
            </a>
          </aside>
        </div>
      ) : null}
    </>
  );
}
