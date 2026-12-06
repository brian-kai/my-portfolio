"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import Arrow from "./arrow-icon";
import ProofViewer, { type ProofViewerItem } from "./proof-viewer";

export type Certificate = {
  title: string;
  issuer: string;
  image: StaticImageData;
  /** Original file (PDF) opened from the viewer. */
  href?: string;
  /** Public verification page, e.g. Coursera's verify link. */
  verifyHref?: string;
  issued: string;
  expires?: string;
  credentialId?: string;
  metric: { value: string; label: string };
  tags: string[];
};

type CertificateGridProps = {
  certificates: Certificate[];
};

const cardClass = "surface-card-interactive group relative overflow-hidden rounded-2xl";

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="pointer-events-none flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <li key={tag} className="tag-chip">
          {tag}
        </li>
      ))}
    </ul>
  );
}

/** The certificate rendered as a sheet of paper, never cropped. */
function Sheet({
  certificate,
  sizes,
  className = "",
}: {
  certificate: Certificate;
  sizes: string;
  className?: string;
}) {
  return (
    <div
      className={`pointer-events-none relative bg-[radial-gradient(circle_at_28%_20%,rgba(110,231,183,0.12),transparent_58%),radial-gradient(circle_at_82%_85%,rgba(252,211,77,0.08),transparent_55%),linear-gradient(180deg,rgba(255,255,255,0.025),rgba(7,11,14,0.35))] ${className}`}
    >
      {/* Absolute box gives the image a definite area to fit into, whatever the card height. */}
      <div className="absolute inset-3 flex items-center justify-center md:inset-4">
        <Image
          src={certificate.image}
          alt={`${certificate.title} 證書`}
          sizes={sizes}
          className="h-auto max-h-full w-auto max-w-full rounded-md bg-white p-0.5 shadow-[0_18px_40px_rgba(0,0,0,0.48)] ring-1 ring-white/25 transition duration-300 motion-safe:group-hover:scale-[1.02]"
        />
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#070a0d]/80 text-slate-100 shadow-[0_8px_20px_rgba(0,0,0,0.45)] backdrop-blur-md transition group-hover:border-emerald-300/70 group-hover:text-emerald-300"
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <circle cx="9" cy="9" r="5.6" />
          <path d="M13.2 13.2 17 17M9 6.6v4.8M6.6 9h4.8" />
        </svg>
      </span>
    </div>
  );
}

function ViewButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`檢視證書：${title}`}
      className="absolute inset-0 z-10 cursor-zoom-in focus:outline-none"
    />
  );
}

function VerifyLink({ href, title }: { href: string; title: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`驗證證書：${title}`}
      className="link-arrow relative z-20"
    >
      驗證 <Arrow kind="external" />
    </a>
  );
}

export default function CertificateGrid({ certificates }: CertificateGridProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const viewerItems: ProofViewerItem[] = certificates.map((certificate) => ({
    title: certificate.title,
    image: certificate.image,
    alt: `${certificate.title} 證書`,
    originalHref: certificate.href,
  }));

  if (certificates.length === 0) {
    return null;
  }

  return (
    <>
      {/* Every certificate gets the same card: a row on phones, a column from sm up. */}
      <ul data-reveal-group className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {certificates.map((certificate, index) => (
          <li key={certificate.title} className={`${cardClass} flex sm:flex-col`}>
            <ViewButton title={certificate.title} onClick={() => setSelectedIndex(index)} />

            <Sheet
              certificate={certificate}
              sizes="(min-width: 1280px) 20vw, (min-width: 640px) 44vw, 36vw"
              className="min-h-44 w-[36%] shrink-0 border-r border-white/10 sm:h-56 sm:w-full sm:border-b sm:border-r-0"
            />

            <div className="flex min-w-0 flex-1 flex-col p-4 md:p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{certificate.issuer}</p>
              <h4 className="mt-1 text-base font-semibold leading-6 text-white md:text-lg">{certificate.title}</h4>

              <div className="mt-3 flex items-end gap-2">
                <span className="stat-value text-3xl font-black leading-none tabular-nums text-white">
                  {certificate.metric.value}
                </span>
                <span className="pb-0.5 text-xs leading-4 text-slate-400">{certificate.metric.label}</span>
              </div>

              <p className="mt-3 font-mono text-xs leading-5 tabular-nums text-slate-400">
                {certificate.issued}
                {certificate.expires ? ` – ${certificate.expires}` : ""}
                {certificate.credentialId ? (
                  <span className="block">ID {certificate.credentialId}</span>
                ) : null}
              </p>

              <div className="mt-3 hidden sm:block">
                <Tags tags={certificate.tags} />
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-4">
                <span className="link-arrow pointer-events-none">
                  查看 <Arrow />
                </span>
                {certificate.verifyHref ? (
                  <VerifyLink href={certificate.verifyHref} title={certificate.title} />
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {selectedIndex !== null ? (
        <ProofViewer
          currentIndex={selectedIndex}
          isOpen
          items={viewerItems}
          onClose={() => setSelectedIndex(null)}
          onIndexChange={setSelectedIndex}
        />
      ) : null}
    </>
  );
}
