import { Fragment } from "react";

/**
 * A date or date range such as "2022.09–2026.06" or "Apr 18, 2026 – Apr 18, 2028".
 * Geist Mono draws the en dash exactly like a hyphen, so in the mono face a range reads
 * "2022.09-2026.06". Each en dash is set in the sans face, where it is visibly longer; the rest
 * keeps the surrounding font, and the text itself (copy, search, tests) is unchanged.
 */
export default function DateRange({ value }: { value: string }) {
  const parts = value.split("–");
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 ? <span className="font-sans">–</span> : null}
          {part}
        </Fragment>
      ))}
    </>
  );
}
