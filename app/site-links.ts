import type { Route } from "next";

// Every place this site links to, written down once. The pages are typed from the app folder itself
// (typedRoutes in next.config.ts), so a link to a page, file or section that does not exist fails the
// build. What the detail pages are called is in app/detail-pages.ts.

/** The homepage's sections in page order: the sidebar numbers them, and the reading-line rule follows them. */
export const homeSections = [
  { label: "About", href: "#about" },
  { label: "Proof", href: "#proof" },
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Certificates", href: "#certificates" },
  { label: "Skills", href: "#skills" },
  { label: "Contact", href: "#contact" },
] as const;

export type HomeSection = (typeof homeSections)[number]["href"];

/** A section of the page itself, as its navs list it. */
export type SectionLink = { label: string; href: `#${string}` };

/** Files in public/file. They open in a new tab. */
export const files = {
  resume: "/file/Huang_Kai-Chun_Resume.pdf",
  graduationPoster: "/file/graduation-project-poster.pdf",
  electricityPoster: "/file/electricity-usage-trend-analysis-poster.pdf",
  competitionAward: "/file/industrial-engineering-competition-award-2026.pdf",
  orAward: "/file/or-competition-award-2026.pdf",
  databaseScholarship: "/file/database-design-scholarship.pdf",
  analysisScholarship: "/file/data-analysis-scholarship.pdf",
  alumniScholarship: "/file/alumni-scholarship-2026.pdf",
  cieAward: "/file/cie-student-paper-honorable-award-2026.pdf",
  ciieAward: "/file/ciie-2026-best-paper-award.pdf",
  ciiePresentation: "/file/ciie-2026-presentation-proof.pdf",
  aiatcl: "/file/AIATCL.pdf",
  toeic: "/file/toeic-score-report.pdf",
} as const;

/** The owner's pages elsewhere. */
export const sites = {
  linkedin: "https://www.linkedin.com/in/凱浚-黃-8197523a9",
  github: "https://github.com/brian-kai",
  repository: "https://github.com/brian-kai/my-portfolio",
  seoDemo: "https://seo-entity-tool-3lm5u8i6p-kevins-projects-7a74b0ff.vercel.app",
} as const;

/** Anywhere a link may go: a page (at a section, too), a section of the page itself, a file or another site. */
export type Href = Route | (typeof files)[keyof typeof files];
