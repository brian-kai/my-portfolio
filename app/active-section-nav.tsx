"use client";

import { isModifiedClick, scrollToSection } from "./scroll-to-section";
import type { SectionLink } from "./site-links";
import { useActiveSection } from "./use-active-section";

/** Inline section nav from lg up (below that the MobileMenu drawer takes over). Colours come from the page's --accent. */
export default function ActiveSectionNav({ items }: { items: readonly SectionLink[] }) {
  const activeHref = useActiveSection(items.map((item) => item.href), { syncHash: true });

  return (
    <div className="nav-track hidden shrink-0 lg:flex">
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          onClick={(event) => {
            if (isModifiedClick(event)) return;
            event.preventDefault();
            scrollToSection(item.href);
          }}
          aria-current={activeHref === item.href ? "true" : undefined}
          className="nav-link"
        >
          {item.label}
        </a>
      ))}
    </div>
  );
}
