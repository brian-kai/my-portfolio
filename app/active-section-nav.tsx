"use client";

import { useEffect, useState } from "react";
import { findActiveSection, scrollToSection } from "./scroll-to-section";

type NavItem = {
  label: string;
  href: string;
};

/** Inline section nav from lg up (below that the MobileMenu drawer takes over). Colours come from the page's --accent. */
export default function ActiveSectionNav({ items }: { items: NavItem[] }) {
  // Same rule as the drawer: the section under the reading line, none while on a hero.
  const [activeHref, setActiveHref] = useState<string | null>(null);

  useEffect(() => {
    const hrefs = items.map((item) => item.href);
    let frame = 0;
    const update = () => {
      frame = 0;
      setActiveHref(findActiveSection(hrefs));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [items]);

  return (
    <div className="nav-track hidden shrink-0 shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] backdrop-blur-md lg:flex">
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          onClick={(event) => {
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
