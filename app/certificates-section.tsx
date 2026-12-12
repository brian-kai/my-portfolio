import CertificateGrid, { type Certificate } from "./certificate-grid";

import aiatclCertificate from "./image/AIATCL.jpg";
// The portrait page cropped to 22:17 from its title to its recognition line, with equal room above
// and below: the QR code and the score the crop edges would slice are covered in the paper's
// colour, and the sides are widened with the page's own background.
import aiatclThumbnail from "./image/AIATCL-thumb.webp";
import aiCertificate from "./image/ai-certificate.png";
import googleCertificate from "./image/google-certificate.png";
// The whole report with the photo, date of birth, registration number and QR codes covered in the
// paper's colour; the name stays, as it is public on the site. The PDF is the same redacted page.
import toeicCertificate from "./image/toeic-score-report-redacted.webp";
// The score panel only, for the card.
import toeicThumbnail from "./image/toeic-score-report-thumb.webp";

// From sm up each card's tags stay on one line, even in the narrowest layouts (four cards at 1280px,
// two at 640px, ~250px for the tags): keep a card's tags short rather than shrinking the chips.
const certificates: Certificate[] = [
  {
    title: "Microsoft AI & ML Engineering",
    issuer: "Coursera / Microsoft",
    image: aiCertificate,
    verifyHref: "https://coursera.org/verify/professional-cert/4U9PB4UL4IW4",
    issued: "Apr 2, 2026",
    metric: { value: "5", label: "courses" },
    tags: ["ML", "Azure", "AI Agents"],
  },
  {
    title: "AIA Talent Certification in AI Literacy",
    issuer: "Taiwan AI Academy",
    // The viewer and the PDF show the whole certificate; the card shows its title, logo and recipient.
    image: aiatclCertificate,
    thumbnail: aiatclThumbnail,
    href: "/file/AIATCL.pdf",
    issued: "Apr 18, 2026",
    expires: "Apr 18, 2028",
    validity: "Valid 2 years",
    credentialId: "CL2504-D017",
    metric: { value: "95", label: "AIATCL exam score" },
    tags: ["AI Literacy", "AIATCL"],
  },
  {
    title: "Google Data Analytics",
    issuer: "Coursera / Google",
    image: googleCertificate,
    verifyHref: "https://coursera.org/verify/professional-cert/R3Y99VZP1AB4",
    issued: "Mar 5, 2026",
    metric: { value: "9", label: "courses" },
    // The tools app/honor-student/page.tsx credits this certificate with, in its order.
    tags: ["SQL", "Tableau", "Python"],
  },
  {
    title: "TOEIC Listening & Reading",
    issuer: "ETS TOEIC",
    // The viewer and the PDF show the redacted report; the card shows its score panel.
    image: toeicCertificate,
    thumbnail: toeicThumbnail,
    href: "/file/toeic-score-report.pdf",
    issued: "Apr 26, 2026",
    metric: { value: "845", label: "L465 · R380" },
    tags: ["English", "Listening", "Reading"],
  },
];

/** The Certificates block of the homepage's Experience section; its anchor and spacing stay in app/page.tsx. */
export default function CertificatesSection() {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h3 className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
          Certificates
        </h3>
        <p className="text-sm leading-6 text-ink-secondary">點擊卡片可檢視完整證書。</p>
      </div>
      <CertificateGrid certificates={certificates} />
    </>
  );
}
