import type { Metadata } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import "./globals.css";
import { safeJsonLdStringify } from "../lib/security";
import PageArrival from "./components/page-arrival";
import { OpenAtTop } from "./components/scroll-to-hash";
import { ToastProvider } from "./components/toast";
import { openingScript } from "./opening";
import { siteDescription, siteTitle, siteUrl } from "./site-config";
import { sites } from "./site-links";
// Not used here. What the root layout imports is one file for all pages; the parts that they share would
// otherwise be in a file of each page's own, in the order of its imports, and be downloaded again and again.
import "./image-lightbox-gallery";
import "./lightbox-image";
import "./subpage-frame";

// Each font has only the characters, weights and features that the site uses: scripts/subset-font.py.
// The fallbacks stand in for each while it is on its way: app/styles/typography.css.
const geistSans = localFont({
  src: "./fonts/Geist.woff2",
  weight: "400 700",
  variable: "--font-geist-sans",
  display: "swap",
  fallback: ["Geist Fallback"],
});

const geistMono = localFont({
  src: "./fonts/GeistMono.woff2",
  weight: "400 700",
  variable: "--font-geist-mono",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Geist Mono Fallback"],
});

const Noto_Sans_TC = localFont({
  src: "./fonts/NotoSansTC.woff2",
  weight: "400 700",
  variable: "--font-noto-sans-tc",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["PingFang TC", "Microsoft JhengHei", "Hiragino Sans", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Kai-Chun Huang",
  alternateName: "Kevin Huang",
  url: siteUrl,
  jobTitle: "AI Engineer",
  description: siteDescription,
  sameAs: [sites.github, sites.linkedin],
  knowsAbout: [
    "Natural Language Processing",
    "Large Language Models",
    "LLaMA 3",
    "Data Analysis",
    "Machine Learning",
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="zh-Hant"
      // The script in the head adds an attribute that React did not render.
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${Noto_Sans_TC.variable} h-full antialiased`}
    >
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: openingScript }} />
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(personJsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-ink antialiased">
        <a href="#content" className="skip-link">
          跳到主要內容
        </a>
        <ToastProvider>{children}</ToastProvider>
        <PageArrival />
        <OpenAtTop />
      </body>
    </html>
  );
}
