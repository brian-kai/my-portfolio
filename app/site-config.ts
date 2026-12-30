import type { Metadata } from "next";

export const siteUrl = "https://my-portfolio-three-sooty-77.vercel.app";
const siteName = "Kevin Huang | Kai-Chun Huang";
export const siteTitle = `${siteName} | AI Engineer`;
export const copyright = `© 2026 ${siteName}. All rights reserved.`;
/** Appended to every subpage title. */
const titleSuffix = " | Kevin Huang";
export const siteDescription =
  "Portfolio of Kai-Chun (Kevin) Huang, AI Engineer: LLM fine-tuning, NLP research, and AI workflow automation projects.";
export const contactEmailUser = "kevin80609";
export const contactEmailDomain = "gmail.com";

/** The share image (app/og-image.tsx), served at /opengraph-image and /twitter-image. */
export const shareImage = { width: 1200, height: 630, type: "image/png", alt: siteTitle };

/**
 * Title, description and share card. Next.js replaces nested metadata (openGraph, twitter) as a
 * whole, so a page that set only its title would share as the homepage.
 */
function shareMetadata(title: string, description: string) {
  return {
    title: { absolute: title },
    description,
    openGraph: {
      title,
      description,
      siteName,
      type: "website",
      locale: "zh_TW",
      images: [{ url: "/opengraph-image", ...shareImage }],
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: "/twitter-image", ...shareImage }] },
  } satisfies Metadata;
}

/** The metadata of the page at `path`, which is its canonical URL. */
export function pageMetadata(path: string, title: string, description: string): Metadata {
  const shared = shareMetadata(path === "/" ? title : `${title}${titleSuffix}`, description);
  return { ...shared, alternates: { canonical: path }, openGraph: { ...shared.openGraph, url: path } };
}

/** The metadata of a page shown at any address (404), so it names no URL. */
export function statusMetadata(title: string, description: string): Metadata {
  return shareMetadata(`${title}${titleSuffix}`, description);
}
