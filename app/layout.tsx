import type { Metadata } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import "./globals.css";
import { safeJsonLdStringify } from "../lib/security";
import { ToastProvider } from "./components/ui-feedback";
import { siteDescription, siteTitle, siteUrl } from "./site-config";
import { sites } from "./site-links";

// The fallbacks stand in for each while it is on its way: app/styles/typography.css.
const geistSans = localFont({
  src: "../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-sans",
  display: "swap",
  fallback: ["Geist Fallback"],
});

const geistMono = localFont({
  src: "../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Geist Mono Fallback"],
});

// One variable subset covers all current Traditional Chinese copy, including the LCP paragraph.
const Noto_Sans_TC = localFont({
  src: "./fonts/NotoSansTC.woff2",
  weight: "100 900",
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
      className={`${geistSans.variable} ${geistMono.variable} ${Noto_Sans_TC.variable} h-full antialiased`}
    >
      <head>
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
      </body>
    </html>
  );
}
