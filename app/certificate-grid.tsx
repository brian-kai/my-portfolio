"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import Arrow from "./arrow-icon";
import { TagChips } from "./components/tag-list";
import DateRange from "./components/date-range";
import { joined } from "./components/line-breaks";
import { EmptyState } from "./components/ui-feedback";
import ProofViewer, { ZoomCue, type ProofViewerItem } from "./viewer";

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

/**
 * The certificate as a sheet of paper on its mat (.paper, .paper-mat). Every card gets the same 22:17
 * sheet, the shape of the landscape certificates, which therefore show whole; a portrait one is
 * cropped to it (its `thumbnail`, or `thumbnailPosition`), and the viewer still opens the whole
 * certificate. The mat is as large as the sheet and an even margin, at every width. Touch screens
 * keep the dimmed sheet; the viewer always shows the image as it is.
 */
function Sheet({ certificate }: { certificate: Certificate }) {
  return (
    <div className="paper-mat pointer-events-none relative self-start rounded-lg border border-line-subtle p-1 sm:self-auto sm:rounded-none sm:border-0 sm:border-b sm:p-4">
      <div className="paper motion-reduce-transform aspect-[22/17] overflow-hidden rounded-[0.3125rem] bg-white shadow-[0_8px_24px_rgb(0_0_0/0.32)] motion-safe:group-hover:scale-[1.02] sm:rounded-md">
        <Image
          src={certificate.thumbnail ?? certificate.image}
          alt={`${certificate.title} 證書`}
          sizes="(min-width: 1536px) 420px, (min-width: 1024px) 28vw, (min-width: 640px) 43vw, 90px"
          className="h-full w-full object-cover"
          style={certificate.thumbnailPosition ? { objectPosition: certificate.thumbnailPosition } : undefined}
        />
      </div>
      <ZoomCue />
    </div>
  );
}

/** Issued (– expires) on the first line, then validity and credential ID: they wrap only between whole items, and no dot is left at a line's edge. */
function Dates({ certificate }: { certificate: Certificate }) {
  const { issued, expires, validity, credentialId } = certificate;
  const range = expires ? `${keepTogether(issued)}\u00a0– ${keepTogether(expires)}` : keepTogether(issued);
  const details = [validity, credentialId ? `ID ${credentialId}` : undefined].filter((detail) => detail !== undefined);

  return (
    <p className="col-span-2 mt-3 font-mono text-xs font-medium leading-5 tabular-nums text-ink-muted sm:col-span-1">
      <DateRange value={range} />
      {details.length > 0 ? joined(details.map(keepTogether), "[--separator-width:1.8em]") : null}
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
      {/* Every certificate gets the same card. On phones its small sheet sits beside the title, the
          rest under both. From sm the sheet takes the card's width, and each card spans six rows of
          the list and shares them (subgrid) with the cards beside it, so their metric boxes, dates,
          tags and links start on the same lines whatever the title length. */}
      <ul data-reveal-group className="grid gap-4 sm:grid-cols-2">
        {certificates.map((certificate, index) => (
          <li
            key={certificate.title}
            className={`${cardClass} grid grid-cols-[6.25rem_minmax(0,1fr)] gap-x-4 p-4 sm:row-span-6 sm:grid-cols-1 sm:grid-rows-subgrid sm:gap-y-0 sm:p-0`}
          >
            <ViewButton title={certificate.title} onClick={() => setSelectedIndex(index)} />

            <Sheet certificate={certificate} />

            <div className="contents min-w-0 sm:row-span-5 sm:grid sm:grid-rows-subgrid sm:gap-y-0 sm:p-4 md:p-5">
              <div className="self-center sm:self-auto">
                <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
                  {certificate.issuer}
                </p>
                <h3 className="mt-1.5 text-base font-semibold leading-6 tracking-tight text-ink md:text-lg">
                  {certificate.title}
                </h3>
              </div>

              <div className="col-span-2 mt-3 flex flex-wrap content-start items-baseline gap-x-2.5 gap-y-0.5 rounded-xl border border-line-subtle bg-cell px-3.5 py-2.5 sm:col-span-1">
                <span className="stat-value text-2xl font-semibold leading-none tracking-tight tabular-nums text-ink md:text-3xl">
                  {certificate.metric.value}
                </span>
                <span className="text-sm leading-5 text-ink-secondary">{certificate.metric.label}</span>
              </div>

              <Dates certificate={certificate} />

              <div className="mt-3 hidden sm:block">
                <TagChips items={certificate.tags} compact />
              </div>

              <div className="col-span-2 mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 sm:col-span-1">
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
