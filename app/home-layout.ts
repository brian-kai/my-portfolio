/** Page width of the homepage's footer; from lg its split layout (homeLayout.split) is wider. */
export const container = "mx-auto max-w-[82rem]";

/**
 * The boxes of the homepage's first screen, used by the page (app/(home)/page.tsx) and by the skeleton
 * shown while it streams in (app/skeletons/home.tsx). Sharing them keeps every placeholder
 * where the page puts the real thing, at every width and window height, so nothing moves when it
 * arrives.
 */
export const homeLayout = {
  // overflow-x: clip, not hidden: hidden makes <main> a scroll container, and the sticky sidebar
  // and About portrait would stick to it (it never scrolls) instead of to the window.
  main: "relative overflow-x-clip bg-canvas text-ink [overflow-wrap:anywhere]",

  // Below lg: a compact bar with the menu, the brand and the résumé. From lg the sidebar holds them.
  bar: "z-nav fixed inset-x-0 top-0 border-b border-line-subtle bg-[var(--bg-nav)] backdrop-blur-xl lg:hidden",
  // Tighter below 350px, where the name and role between the two buttons need all the room there is.
  barRow: "flex items-center justify-between gap-3 px-4 py-3 max-[349px]:gap-2 md:px-8",
  barResume: "btn-sm shrink-0 max-[349px]:gap-1 max-[349px]:px-2",

  // From lg: a sticky identity column on the left (35%, 31% from xl) and the sections scrolling
  // past it on the right, in the window's own scroll (hash links, Back and the reading line work as
  // before). The two sides are 64px apart, the 1px rule in the middle: the right column is about
  // 780px wide at 1280px and 890px at 1440px. Below lg the same column is the hero, followed by
  // the sections.
  split: "relative lg:mx-auto lg:flex lg:max-w-[92rem] lg:px-8 xl:px-12",

  // One window tall, its spacing tightened on shorter windows (lg-short:, lg-shorter: in
  // app/styles/tokens.css). -ml-3 / pl-3 leave room for the focus rings, which the column's own
  // scrolling (only on very short windows) would otherwise clip at its left edge.
  sidebar:
    "relative isolate pt-16 lg:sticky lg:top-0 lg:-ml-3 lg:flex lg:h-screen lg:w-[calc(35%+0.75rem)] lg:shrink-0 lg:flex-col lg:justify-between lg:gap-6 lg:self-start lg:overflow-y-auto lg:border-r lg:border-white/[0.06] lg:py-12 lg:pl-3 lg:pr-8 xl:w-[calc(31%+0.75rem)] xl:pr-10 lg-short:gap-4 lg-short:py-7 lg-shorter:gap-2 lg-shorter:py-4",
  // From lg the glow is centred and smaller, so it fades out before the column's left edge (which,
  // unlike the window's, would otherwise show as a faint seam).
  glow: "pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_75%_55%_at_22%_18%,rgb(var(--accent)/0.045),transparent_65%)] lg:bg-[radial-gradient(ellipse_60%_50%_at_45%_20%,rgb(var(--accent)/0.045),transparent_65%)]",
  brand: "mb-5 hidden lg:block lg-short:mb-3 lg-shorter:mb-2",
  hero: "px-5 pb-10 pt-12 sm:px-6 md:px-8 md:pb-14 md:pt-20 lg:p-0",
  status: "lg:text-xs xl:text-sm",
  greeting:
    "mb-4 mt-6 text-base text-ink-muted md:text-lg lg:mb-3 lg:text-base lg-short:mb-2 lg-short:mt-3.5 lg-shorter:mb-1 lg-shorter:mt-2",
  headline:
    "text-[2.45rem] font-semibold leading-[1.06] tracking-tight text-ink min-[360px]:text-[2.6rem] sm:text-5xl md:text-6xl lg:text-5xl xl:text-[3.5rem] lg-shorter:text-4xl xl:lg-shorter:text-[2.75rem]",
  intro:
    "mt-6 max-w-2xl text-base leading-[1.8] text-ink-secondary md:text-lg lg:mt-5 lg:text-[15px] lg:leading-7 lg-short:mt-3 lg-short:leading-6 lg-shorter:mt-2 lg-shorter:text-sm lg-shorter:leading-[1.45]",
  // Side by side from 360px, so About still starts within the first screen on phones.
  actions:
    "mt-8 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center lg:mt-7 lg-short:mt-4 lg-shorter:mt-3",
  projectsAction: "btn-lg px-3 sm:px-6 lg:hidden",
  resumeAction: "hidden px-5 lg:inline-flex",
  contactAction: "btn-lg px-3 sm:px-6 lg:min-h-11 lg:px-5 lg:text-sm",
  sidebarEnd: "relative hidden lg:block",
  sidebarEndRow: "flex items-center justify-between gap-3 pr-1 xl:pr-2",
  place: "whitespace-nowrap font-mono text-xs uppercase tracking-[0.14em] text-ink-muted",
  copyright: "mt-4 text-xs leading-5 text-ink-muted lg-short:mt-2.5 lg-shorter:mt-1.5",

  column: "min-w-0 lg:flex-1 lg:pl-8 lg:pt-6",
  // Phones and tablets: full-width sections, the first two on bands. From lg: the right column, no
  // side padding, the sections ruled off by a hairline and 80px apart (40px each side of the rule).
  section: "relative px-5 py-12 sm:px-6 md:px-8 md:py-16 lg:px-0 lg:py-10",
  // About opens the column. From lg its eyebrow is level with the sidebar's first line, 64px from
  // the top: the column's 24px (where a nav click lands any section) and the section's own 40px, as
  // everywhere. Shorter windows tighten the sidebar to 40px and 24px, and About's top to match.
  about: "lg-short:pt-4 lg-shorter:pt-0",
  aboutGrid: "grid items-start gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-10",
  portrait: "relative h-[24rem] overflow-hidden rounded-2xl border border-line-subtle bg-cell sm:h-[30rem] lg:h-auto lg:aspect-[4/5]",
  facts: "surface-inset mt-3 px-4 py-3 text-sm leading-6",
  program: "font-medium text-ink",
  // In the 13rem column (lg to xl) the focus line needs 13px to stay on one line.
  focus: "mt-0.5 font-mono text-ink-muted lg:max-xl:text-[13px]",
  factsPlace: "font-mono text-ink-muted lg:max-xl:text-[13px]",
  lead: "text-phrase max-w-[34em] text-xl font-semibold leading-9 tracking-tight text-ink md:text-2xl md:leading-10",
  paragraphs: "mt-5 grid gap-4",
  paragraph: "max-w-measure text-base leading-[1.8] text-ink-secondary",
  work: "mt-12 border-t border-line-subtle pt-10",
  workLabel: "mb-5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted",
  // Three across on tablets; from lg, in the narrower right column, one card per row with its two
  // points side by side.
  workCards: "grid gap-4 md:grid-cols-3 lg:grid-cols-1",
  workCard: "surface-card flex h-full flex-col p-5 md:p-6",
  workTitle: "text-lg font-semibold tracking-tight text-ink",
  workPoints: "mt-4 grid gap-3 lg:grid-cols-2 lg:gap-x-6",
  workPoint: "flex gap-3 text-sm leading-6 text-ink-secondary",
} as const;

/** A row of the sidebar's section nav; apart from homeLayout because app/side-nav.tsx runs in the browser. */
export const sideNavLink = "side-nav-link lg-short:py-1 lg-shorter:py-[2px]";
