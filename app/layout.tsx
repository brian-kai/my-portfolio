import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_TC } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import { safeJsonLdStringify } from "../lib/security";
import { githubUrl, linkedinUrl, siteDescription, siteName, siteTitle, siteUrl } from "./site-config";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const notoSansTC = Noto_Sans_TC({
  variable: "--font-noto-sans-tc",
  preload: false,
  display: "swap",
  adjustFontFallback: false,
  fallback: ["PingFang TC", "Microsoft JhengHei", "Hiragino Sans", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: "%s | Kevin Huang",
  },
  description: siteDescription,
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: "/",
    siteName,
    type: "website",
    locale: "zh_TW",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Kai-Chun Huang",
  alternateName: "Kevin Huang",
  url: siteUrl,
  jobTitle: "NLP / LLM AI Engineer",
  description: siteDescription,
  sameAs: [githubUrl, linkedinUrl].filter(Boolean),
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
      className={`${geistSans.variable} ${geistMono.variable} ${notoSansTC.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(personJsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <a href="#content" className="skip-link">
          跳到主要內容
        </a>
        {children}
      </body>
    </html>
  );
}
