# Kevin Huang · portfolio

The personal site of Kai-Chun (Kevin) Huang: Next.js 16 (App Router), React 19 and Tailwind CSS 4.
Every page is rendered per request, because `proxy.ts` gives each one a fresh CSP nonce.

## Visual Style & Design System

The UI follows a Linear / Vercel minimalist dark engineering aesthetic organized across [`app/globals.css`](app/globals.css) (`app/styles/tokens.css`, `typography.css`, `buttons-accent.css`, and `surfaces-motion.css`) and [`app/layout.tsx`](app/layout.tsx):

- **Surface Hierarchy (Obsidian / Graphite):** Layered neutral dark tokens from `--bg-canvas` (`#09090b`), `--bg-subtle` (`#0e0e11`), `--bg-cell` (`#101013`), `--bg-surface` (`#121215`), and `--bg-surface-hover` (`#17171b`) up to `--bg-elevated` (`#18181c`), paired with translucent `--bg-nav` and `--bg-overlay`.
- **Restrained CTA & Accent Scopes:** High-contrast primary CTAs (`--cta-primary-bg` `#fafafa`, `--cta-primary-bg-hover` `#e8e8ec`, `--cta-primary-fg` `#09090b`) and charcoal-graphite secondary actions (`.btn-secondary` with a 1px top gradient `::before` border). Precision emerald (`--accent` `#34d399`, `--accent-strong` `#6ee7b7`) is restrained to the breathing `.status-dot` indicator ([`app/components/status-badge.tsx`](app/components/status-badge.tsx)), `.link-arrow` cues, active navigation state, scroll progress bar, and subtle ambient glows; warm amber (`.theme-amber`, `[data-tone="amber"]`, `#f5c451` / `#fde080` / `--gold-text`) is reserved exclusively for honors and awards.
- **Borders, Specular Surfaces & Media Integration:** 1px hairline border tokens (`--border-subtle`, `--border-default`, `--border-strong`), 1px top specular edge highlights (`--specular-top`, `--specular-top-hover`, `--surface-highlight`), and rAF-throttled radial pointer spotlights ([`app/components/card-spotlight.tsx`](app/components/card-spotlight.tsx), `--spotlight-color`) across cards, `.surface-panel[data-spotlight]` showcase/skill panels, `[data-tone="amber"]` honor cards, and 2×2 Selected Proof cells ([`app/components/proof-grid.tsx`](app/components/proof-grid.tsx)). Bright technical diagrams integrate seamlessly via `.media-diagram-frame` / `.media-diagram-img` (`surface="diagram"` in [`app/lightbox-image.tsx`](app/lightbox-image.tsx)) while opening full-clarity originals in the lightbox.
- **Spacing, Radii & Typography:** Consistent 4px/8px spacing and radius scale (`--radius-xs` through `--radius-panel`/`--radius-pill`), WCAG 2.2 AA verified 3-tier text hierarchy (`--text-primary` `#f4f4f5`, `--text-secondary` `#a8a8b4`, `--text-muted` `#8f8f9c`), `font-medium`/`font-semibold` headings with `tracking-tight` and `.heading-gradient` (`--heading-gradient`: `#ffffff` → `rgb(255 255 255 / 0.72)`) across white hero, section `<h2>`, and subpage headings, balanced mixed CJK/Latin line-heights, and self-hosted `Geist`, `Geist Mono`, and `Noto Sans TC` via `next/font/google`.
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
  - Full focus trapping, `Escape` dismissal, focus restoration (`app/use-dialog.ts`), and keyboard zoom/navigation shortcuts in [`app/proof-viewer.tsx`](app/proof-viewer.tsx).

## Dependencies, Environment & Commands

No additional runtime or dev dependencies were added to `package.json` (`next`, `react`, and `react-dom` remain the only runtime dependencies). Running the full browser E2E suite requires Playwright with Chromium installed (`npm i -D playwright && npx playwright install chromium`).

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
