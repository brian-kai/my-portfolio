/**
 * Marks the point PAGE_END_SLACK (lib/ui.ts) above the end of the page: the section navs mark the last
 * section from the moment it enters the window (app/use-active-section.ts). Belongs in the page's <main>.
 */
export default function PageEnd() {
  return <span data-page-end aria-hidden="true" className="pointer-events-none absolute bottom-6 left-0 h-0 w-px" />;
}
