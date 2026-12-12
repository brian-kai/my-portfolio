"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import Arrow from "./arrow-icon";
import DateRange from "./components/date-range";
import { EmptyState } from "./components/ui-feedback";
import ProofViewer, { ZoomIcon, type ProofViewerItem } from "./proof-viewer";

export type Certificate = {
  title: string;
  issuer: string;
  /** The whole certificate; the viewer always shows this. */
  image: StaticImageData;
  /** Shown on the card instead of `image`, e.g. a crop without personal details. Make it 22:17, the card's sheet. */
  thumbnail?: StaticImageData;
  /** Which part of an image of another shape the card's 22:17 sheet keeps (CSS object-position, e.g. "50% 23%"). */
  thumbnailPosition?: string;
  /** Original file (PDF) opened from the viewer. */
  href?: string;
  /** Public verification page, e.g. Coursera's verify link. */
  verifyHref?: string;
  issued: string;
  expires?: string;
  /** How long the certificate stays valid, shown with its dates, e.g. "Valid 2 years". */
  validity?: string;
  credentialId?: string;
  metric: { value: string; label: string };
  tags: string[];
};

type CertificateGridProps = {
  certificates: Certificate[];
};

const cardClass = "surface-card-interactive motion-reduce-transform group relative overflow-hidden rounded-2xl";

/** "Apr 18, 2026" with no-break spaces, so a line of dates wraps only between whole dates. */
const keepTogether = (text: string) => text.replace(/ /g, "\u00a0");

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

/**
 * The certificate as a sheet of paper. Every card gets the same 22:17 sheet, the shape of the
 * landscape certificates, which therefore show whole; a portrait one is cropped to it (its
 * `thumbnail`, or `thumbnailPosition`), and the viewer still opens the whole certificate.
 *
 * At rest the white paper, frame included, is dimmed and slightly desaturated under an inner shadow,
 * so it sits in the dark card instead of glaring; hovering the card or focusing its button with the
 * keyboard (the same state as the card's focus outline) restores the original colours. Touch screens
 * keep the dimmed sheet; the viewer always shows the image as it is.
 */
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
      {/* Absolute box gives the sheet a definite area to fit into, whatever the card height:
          the sheet takes the box's width on phones (a column) and its height from sm (a band). */}
      <div className="absolute inset-3 flex items-center justify-center md:inset-4">
        {/* `transition` covers filter as well as the hover scale. */}
        <div className="motion-reduce-transform relative aspect-[22/17] w-full overflow-hidden rounded-md bg-white p-0.5 shadow-[0_14px_32px_rgba(0,0,0,0.48)] ring-1 ring-white/20 brightness-78 saturate-85 transition duration-200 ease-out group-hover:filter-none group-has-[button:focus-visible]:filter-none motion-safe:group-hover:scale-[1.02] sm:h-full sm:w-auto">
          <Image
            src={certificate.thumbnail ?? certificate.image}
            alt={`${certificate.title} 證書`}
            sizes={sizes}
            className="h-full w-full rounded-[0.3125rem] object-cover"
            style={certificate.thumbnailPosition ? { objectPosition: certificate.thumbnailPosition } : undefined}
          />
          {/* Inner hairline and soft vignette: the sheet looks set into the card. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.24),inset_0_1px_2px_rgb(0_0_0/0.2),inset_0_0_20px_rgb(0_0_0/0.12)] transition-opacity duration-200 ease-out group-hover:opacity-0 group-has-[button:focus-visible]:opacity-0"
          />
        </div>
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

/** Issued (– expires) on the first line, then validity and credential ID; each wraps only between whole items. */
function Dates({ certificate }: { certificate: Certificate }) {
  const { issued, expires, validity, credentialId } = certificate;
  const range = expires ? `${keepTogether(issued)}\u00a0– ${keepTogether(expires)}` : keepTogether(issued);
  const details = [validity, credentialId ? `ID ${credentialId}` : undefined].filter((detail) => detail !== undefined);

  return (
    <p className="mt-3 font-mono text-xs font-medium leading-5 tabular-nums text-ink-muted">
      <DateRange value={range} />
      {details.length > 0 ? <span className="block">{details.map(keepTogether).join("\u00a0· ")}</span> : null}
    </p>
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
      {/* Every certificate gets the same card: a row on phones, a column from sm up. From sm each card
          spans six rows of the list and shares them (subgrid) with the cards beside it, so their
          metric boxes, dates, tags and links start on the same lines whatever the title length. */}
      <ul data-reveal-group className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {certificates.map((certificate, index) => (
          <li
            key={certificate.title}
            className={`${cardClass} flex sm:row-span-6 sm:grid sm:grid-rows-subgrid sm:gap-y-0`}
          >
            <ViewButton title={certificate.title} onClick={() => setSelectedIndex(index)} />

            <Sheet
              certificate={certificate}
              sizes="(min-width: 640px) 248px, 30vw"
              className="min-h-44 w-[36%] shrink-0 border-r border-line-subtle sm:h-56 sm:w-full sm:border-b sm:border-r-0"
            />

            <div className="flex min-w-0 flex-1 flex-col p-4 sm:row-span-5 sm:grid sm:grid-rows-subgrid sm:gap-y-0 md:p-5">
              <div>
                <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                  {certificate.issuer}
                </p>
                <h4 className="mt-1.5 text-base font-semibold leading-6 tracking-tight text-ink md:text-lg">
                  {certificate.title}
                </h4>
              </div>

              <div className="mt-3 flex flex-wrap content-start items-baseline gap-x-2.5 gap-y-0.5 rounded-xl border border-line-subtle bg-cell px-3.5 py-2.5">
                <span className="stat-value text-2xl font-semibold leading-none tracking-tight tabular-nums text-ink md:text-3xl">
                  {certificate.metric.value}
                </span>
                <span className="text-sm leading-5 text-ink-secondary">{certificate.metric.label}</span>
              </div>

              <Dates certificate={certificate} />

              <div className="mt-3 hidden sm:block">
                <Tags tags={certificate.tags} />
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-4">
                {/* As tall as the 驗證 link (min-height 1.5rem), so link rows line up across cards. */}
                <span className="link-arrow pointer-events-none min-h-6">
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
