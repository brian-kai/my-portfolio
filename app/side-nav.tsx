"use client";

import { scrollToSection } from "./scroll-to-section";
import { useActiveSection } from "./use-active-section";

type NavItem = {
  label: string;
  href: string;
};

/**
 * The homepage's section nav from lg up, in the sticky sidebar (below lg the MobileMenu drawer
 * lists the same sections): numbered, one per line. The section being read gets a longer rule and
 * bright text; a click scrolls to the section the way the drawer does.
 */
export default function SideNav({ items }: { items: NavItem[] }) {
  const activeHref = useActiveSection(items.map((item) => item.href));

  return (
    <nav aria-label="章節導覽" className="side-nav relative hidden lg:block">
      <ol className="grid">
        {items.map((item, index) => (
          <li key={item.href}>
            <a
              href={item.href}
              onClick={(event) => {
                event.preventDefault();
                scrollToSection(item.href);
              }}
              aria-current={activeHref === item.href ? "true" : undefined}
              className="side-nav-link lg-short:py-1 lg-shorter:py-[2px]"
            >
              <span className="side-nav-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="side-nav-rule" aria-hidden="true" />
              <span>{item.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
