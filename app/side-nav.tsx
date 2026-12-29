"use client";

import { sideNavLink } from "./home-layout";
import { isModifiedClick, scrollToSection } from "./scroll-to-section";
import type { SectionLink } from "./site-links";
import { useActiveSection } from "./use-active-section";

/**
 * The homepage's section nav from lg up, in the sticky sidebar (below lg the MobileMenu drawer
 * lists the same sections): numbered, one per line. The section being read gets a longer rule and
 * bright text; a click marks its section at once and scrolls to it, the way the drawer does.
 */
export default function SideNav({ items }: { items: readonly SectionLink[] }) {
  // From lg the page opens on its first section, so that one is marked in the server's HTML already.
  const activeHref = useActiveSection(items.map((item) => item.href), {
    initial: items[0]?.href,
    syncHash: true,
  });

  return (
    <nav aria-label="章節導覽" className="side-nav relative hidden lg:block">
      <ol className="grid">
        {items.map((item, index) => (
          <li key={item.href}>
            <a
              href={item.href}
              onClick={(event) => {
                if (isModifiedClick(event)) return;
                event.preventDefault();
                scrollToSection(item.href);
              }}
              aria-current={activeHref === item.href ? "true" : undefined}
              className={sideNavLink}
            >
              <span className="side-nav-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="side-nav-rule" aria-hidden="true" />
              <span className="side-nav-label">{item.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
