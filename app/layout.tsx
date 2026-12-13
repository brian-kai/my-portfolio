import type { Metadata } from "next";
import localFont from "next/font/local";
import "@fontsource-variable/noto-sans-tc";
import { headers } from "next/headers";
import "./globals.css";
import { safeJsonLdStringify } from "../lib/security";
import { ToastProvider } from "./components/ui-feedback";
import { githubUrl, linkedinUrl, siteDescription, siteTitle, siteUrl } from "./site-config";

const geistSans = localFont({
  src: "../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = localFont({
  src: "../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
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
