# Kevin Huang · portfolio

The personal site of Kai-Chun (Kevin) Huang: Next.js 16 (App Router), React 19 and Tailwind CSS 4.
Every page is rendered per request, because `proxy.ts` gives each one a fresh CSP nonce.

## Visual Style & Design System

The UI follows a Linear / Vercel minimalist dark engineering aesthetic organized across [`app/globals.css`](app/globals.css) (`app/styles/tokens.css`, `typography.css`, `buttons-accent.css`, and `surfaces-motion.css`) and [`app/layout.tsx`](app/layout.tsx):

- **Surface Hierarchy (Obsidian / Graphite):** Layered neutral dark tokens from `--bg-canvas` (`#09090b`), `--bg-subtle` (`#0e0e11`), `--bg-cell` (`#101013`), `--bg-surface` (`#121215`), and `--bg-surface-hover` (`#17171b`) up to `--bg-elevated` (`#18181c`), paired with translucent `--bg-nav` and `--bg-overlay`.
- **Restrained CTA & Accent Scopes:** High-contrast primary CTAs (`--cta-primary-bg` `#fafafa`, `--cta-primary-bg-hover` `#e8e8ec`, `--cta-primary-fg` `#09090b`) and charcoal-graphite secondary actions (`.btn-secondary` with a 1px top gradient `::before` border). Precision emerald (`--accent` `#34d399`, `--accent-strong` `#6ee7b7`) is restrained to the breathing `.status-dot` indicator ([`app/components/status-badge.tsx`](app/components/status-badge.tsx)), `.link-arrow` cues, active navigation state, scroll progress bar, and subtle ambient glows; warm amber (`.theme-amber`, `[data-tone="amber"]`, `#f5c451` / `#fde080` / `--gold-text`) is reserved exclusively for honors and awards.
- **Borders, Specular Surfaces & Media Integration:** 1px hairline border tokens (`--border-subtle`, `--border-default`, `--border-strong`), 1px top specular edge highlights (`--specular-top`, `--specular-top-hover`, `--surface-highlight`), and rAF-throttled radial pointer spotlights ([`app/components/card-spotlight.tsx`](app/components/card-spotlight.tsx), `--spotlight-color`) across cards, `.surface-panel[data-spotlight]` showcase/skill panels, `[data-tone="amber"]` honor cards, and 2×2 Selected Proof cells ([`app/components/proof-grid.tsx`](app/components/proof-grid.tsx)). Bright technical diagrams integrate seamlessly via `.media-diagram-frame` / `.media-diagram-img` (`surface="diagram"` in [`app/lightbox-image.tsx`](app/lightbox-image.tsx)) while opening full-clarity originals in the lightbox.
- **Spacing, Radii & Typography:** Consistent 4px/8px spacing and radius scale (`--radius-xs` through `--radius-panel`/`--radius-pill`), WCAG 2.2 AA verified 3-tier text hierarchy (`--text-primary` `#f4f4f5`, `--text-secondary` `#a8a8b4`, `--text-muted` `#8f8f9c`), `font-medium`/`font-semibold` headings with `tracking-tight` and `.heading-gradient` (`--heading-gradient`: `#ffffff` → `rgb(255 255 255 / 0.72)`) across white hero, section `<h2>`, and subpage headings, balanced mixed CJK/Latin line-heights, and self-hosted `Geist`, `Geist Mono`, and `Noto Sans TC` via `next/font/local` (see [local font maintenance](docs/TESTING.md#local-fonts)).
- **Motion & Focus:** Unified `150ms–200ms ease-out` transitions (`--duration-fast` `150ms`, `--duration-base` `180ms`, `--duration-slow` `200ms`, `--ease-out`), crisp keyboard `:focus-visible` outlines/inset rings, slide-only first-paint hero reveal (preserving LCP), and full `prefers-reduced-motion` support.

## Frontend UI/UX, Boundary States & RWD/A11y

- **Responsive Architecture:** Verified across mobile (`320px` / `375px`), tablet (`768px`), and desktop (`1440px+`) viewports with zero horizontal overflow, single-line header navigation, mobile drawer navigation (`app/mobile-menu.tsx`), and single-line email copy display from `360px` up (`app/contact-links.tsx`).
- **Route Loading & Feedback Primitives:**
  - Route-level Suspense loading fallback in [`app/loading.tsx`](app/loading.tsx) matching the fixed `h-16` header and obsidian canvas without layout shift.
  - Reusable UX feedback system in [`app/components/ui-feedback.tsx`](app/components/ui-feedback.tsx) exporting `ToastProvider`, `useToast`, `Skeleton`, `Spinner`, `EmptyState`, and `AlertBanner`.
  - Branded boundary views in [`app/error.tsx`](app/error.tsx) (using `AlertBanner`, opaque `error.digest` logging only, and `unstable_retry ?? reset`) and [`app/not-found.tsx`](app/not-found.tsx) (404 destination directory).
- **Accessibility & Keyboard Interaction:**
  - Zero `axe-core` WCAG 2.2 A/AA violations across all pages, drawers, and dialogs.
  - WAI-ARIA tab keyboard navigation (`ArrowLeft` / `ArrowRight` / `Home` / `End` with roving `tabIndex`) in [`app/llama-marketing-system/experiment-tabs.tsx`](app/llama-marketing-system/experiment-tabs.tsx).
  - Full focus trapping, `Escape` dismissal, focus restoration (`app/use-dialog.ts`), and keyboard zoom/navigation shortcuts in [`app/proof-viewer.tsx`](app/proof-viewer.tsx), which shows each image in a rounded, bordered frame that its fit maths count.

## Page Composition & Content Conventions

- **Homepage modules:** [`app/page.tsx`](app/page.tsx) keeps the hero, the section wrappers and their rhythm (`py-12` / `md:py-16` for every section below the hero, so each boundary is 96px / 128px). Each section body lives in its own module: [`app/projects-showcase.tsx`](app/projects-showcase.tsx) (the two main cases) with [`app/more-projects.tsx`](app/more-projects.tsx) (the other four, listed without a filter), [`app/experience-timeline.tsx`](app/experience-timeline.tsx), [`app/certificates-section.tsx`](app/certificates-section.tsx) with [`app/certificate-grid.tsx`](app/certificate-grid.tsx), [`app/skill-work-matrix.tsx`](app/skill-work-matrix.tsx) and [`app/site-footer.tsx`](app/site-footer.tsx). The shared column width is in [`app/home-layout.ts`](app/home-layout.ts).
- **Hero and role:** the headline is the role, *AI Engineer*, in the white `.heading-gradient`, with the name above it and two actions (瀏覽精選專案, 與我聯繫); each keeps to one line from 320px. The `<title>` and description ([`app/site-config.ts`](app/site-config.ts)), the JSON-LD `jobTitle`, the header subtitle and the share card say the same role. The site's icons are SVG: no page renders a system emoji.
- **More research & projects:** a card with a paper shows it in a left-ruled note; a card without one gets a `scope` note in the same style (its core output or technical scope, condensed from the project's own material: the stack in `skill-work-data.ts`, the poster), so the cards of a row end within a line of each other above their links.
- **Experience:** awards live in *Honors & awards*, roles in the timeline. Timeline entries fall into three filters (全部 / 工作與研究 / 教學與分享, via `experienceGroups`), and `featured: true` gives one entry (the internship) an accent border and a *Featured* label. Under 全部 the timeline shows its four newest entries (the internship and the 國科會 role among them) and keeps the rest in the page, `hidden`, behind 展開全部（7 項）/ 收合; a group filter shows its whole group. The view is kept for the tab, so Back to the homepage finds the entry the reader followed where it was; a reload starts from the default view. Date ranges render through [`app/components/date-range.tsx`](app/components/date-range.tsx), which sets the en dash in the sans face because Geist Mono draws it like a hyphen.
- **Certificates:** every card uses one 22:17 sheet (the landscape certificates' own shape), and the cards share rows through CSS subgrid, so their metric boxes, dates, tags and links line up. At rest the white sheet is dimmed (`brightness-78 saturate-85`) under an inner shadow, so it sits in the dark card; hovering the card, or focusing its button with the keyboard, restores its own colours over 200ms ease-out, and the viewer always shows the original. Each card's tags stay on one line from 640px: keep them short rather than shrinking the chips. `thumbnail` (a crop, such as the TOEIC score panel, or the AIA certificate from its title to its recognition line with room around both) or `thumbnailPosition` (an `object-position` for portrait certificates) chooses what the card shows; the viewer always opens the whole `image` and its PDF. The TOEIC `image` and PDF are one redacted page: the photo, date of birth, registration number and QR codes are covered in the paper's colour, and the name stays. `validity` is shown with the dates, never as a tag.
- **Skills:** `defaultSkill` in [`app/skill-work-data.ts`](app/skill-work-data.ts) is selected in the server-rendered page, so the skill → works highlight is visible on arrival without scrolling the page.
- **Dense diagrams:** a diagram unreadable at card size gets a dark summary instead ([`app/components/workflow-preview.tsx`](app/components/workflow-preview.tsx): numbered stages under the same zoom badge as `LightboxImage`), which opens the full-resolution original in the viewer.
- **Links to another page's section:** [`app/components/scroll-to-hash.tsx`](app/components/scroll-to-hash.tsx), rendered with each page's content, lands links such as `/#contact` or `/conference#first-place` on their target once the page has streamed in behind `app/loading.tsx`. It scrolls only while the page is still at the top, and never after Back/Forward.
- **Back-to-top clearance:** the homepage footer and the detail pages' content column end with `pb-21` / `md:pb-24`, so at the end of any page the fixed ↑ button stays at least 24px from the last links and panel.

## Dependencies, Environment & Commands

Run `npm ci` with Node 24. Geist and Playwright are pinned in the lockfile. The Noto Sans TC subset ships in app/fonts. Run `npx playwright install chromium` or set `CHROMIUM_PATH` to an installed Chromium executable for the browser checks.

```bash
npm install
npm run dev                           # local dev server at http://localhost:3000
npm run lint                          # ESLint checks
npx next typegen && npx tsc --noEmit  # Next.js route types & TypeScript check
npm test                              # unit and fast-check property tests
npm run build && npm run test:e2e     # production build + HTTP, content & Playwright browser suites
npm run bench                         # benchmarks of the critical paths (after a build)
```

## Documentation

- [docs/TESTING.md](docs/TESTING.md): the test suites and the historical bugs each one covers.
- [docs/INVARIANTS.md](docs/INVARIANTS.md): the rules the code relies on, with their proofs.
- [docs/PERFORMANCE.md](docs/PERFORMANCE.md): benchmarks, profile, and the limit the per-request
  nonce puts on page speed.
