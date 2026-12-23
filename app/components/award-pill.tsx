/** An award's name in gold, with its star. */
export default function AwardPill({ children }: { children: string }) {
  return <span className="pill pill-gold rounded-md text-sm font-semibold">★ {children}</span>;
}
