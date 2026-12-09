"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import Arrow from "./arrow-icon";
import { EmptyState } from "./components/ui-feedback";
import ProofViewer, { ZoomIcon, type ProofViewerItem } from "./proof-viewer";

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

const cardClass = "surface-card-interactive motion-reduce-transform group relative overflow-hidden rounded-2xl";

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
      className={`pointer-events-none relative bg-[radial-gradient(circle_at_30%_20%,rgb(var(--accent)/0.065),transparent_58%),linear-gradient(180deg,rgba(255,255,255,0.02),rgba(9,9,11,0.5))] ${className}`}
    >
      {/* Absolute box gives the image a definite area to fit into, whatever the card height. */}
      <div className="absolute inset-3 flex items-center justify-center md:inset-4">
        <Image
          src={certificate.image}
          alt={`${certificate.title} 證書`}
          sizes={sizes}
          className="motion-reduce-transform h-auto max-h-full w-auto max-w-full rounded-md bg-white p-0.5 shadow-[0_14px_32px_rgba(0,0,0,0.48)] ring-1 ring-white/20 transition duration-200 ease-out motion-safe:group-hover:scale-[1.02]"
        />
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-line-default bg-[var(--bg-nav)] text-ink shadow-sm backdrop-blur-md transition duration-150 ease-out group-hover:border-[rgb(var(--accent)/0.6)] group-hover:text-[rgb(var(--accent-strong))]"
      >
        <ZoomIcon className="h-4 w-4" />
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
      className="absolute inset-0 z-10 cursor-zoom-in rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[rgb(var(--accent)/0.75)]"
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
    return (
      <EmptyState
        title="尚無證照資料"
        description="目前沒有可顯示的證書紀錄。"
      />
    );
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
              className="min-h-44 w-[36%] shrink-0 border-r border-line-subtle sm:h-56 sm:w-full sm:border-b sm:border-r-0"
            />

            <div className="flex min-w-0 flex-1 flex-col p-4 md:p-5">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                {certificate.issuer}
              </p>
              <h4 className="mt-1.5 text-base font-semibold leading-6 tracking-tight text-ink md:text-lg">
                {certificate.title}
              </h4>

              <div className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 rounded-xl border border-line-subtle bg-cell px-3.5 py-2.5">
                <span className="stat-value text-2xl font-semibold leading-none tracking-tight tabular-nums text-ink md:text-3xl">
                  {certificate.metric.value}
                </span>
                <span className="text-sm leading-5 text-ink-secondary">{certificate.metric.label}</span>
              </div>

              <p className="mt-3 font-mono text-xs font-medium leading-5 tabular-nums text-ink-muted">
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
          items={viewerItems}
          onClose={() => setSelectedIndex(null)}
          onIndexChange={setSelectedIndex}
        />
      ) : null}
    </>
  );
}
