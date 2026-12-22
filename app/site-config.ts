import type { Metadata } from "next";

export const siteUrl = "https://my-portfolio-three-sooty-77.vercel.app";
export const siteName = "Kevin Huang | Kai-Chun Huang";
export const siteTitle = `${siteName} | AI Engineer`;
export const copyright = `© 2026 ${siteName}. All rights reserved.`;
/** Appended to every subpage title. */
export const titleSuffix = " | Kevin Huang";
export const siteDescription =
  "Portfolio of Kai-Chun (Kevin) Huang, AI Engineer: LLM fine-tuning, NLP research, and AI workflow automation projects.";
export const resumeHref = "/file/Huang_Kai-Chun_Resume.pdf";
export const contactEmailUser = "kevin80609";
export const contactEmailDomain = "gmail.com";
export const seoDemoUrl = "https://seo-entity-tool-3lm5u8i6p-kevins-projects-7a74b0ff.vercel.app";
export const githubUrl = "https://github.com/brian-kai";
// Set to the full profile URL (https://www.linkedin.com/in/...) to show LinkedIn in Contact and structured data.
export const linkedinUrl = "https://www.linkedin.com/in/凱浚-黃-8197523a9";

/** The share image (app/og-image.tsx), served at /opengraph-image and /twitter-image. */
export const shareImage = { width: 1200, height: 630, type: "image/png", alt: siteTitle };

/**
 * Title, description, canonical URL and share card of one page. Next.js replaces nested metadata
 * (openGraph, twitter) as a whole, so a page that set only its title would share as the homepage.
 */
export function pageMetadata(path: string, title: string, description: string): Metadata {
  const fullTitle = path === "/" ? title : `${title}${titleSuffix}`;
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName,
      type: "website",
      locale: "zh_TW",
      images: [{ url: "/opengraph-image", ...shareImage }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [{ url: "/twitter-image", ...shareImage }] },
  };
}
