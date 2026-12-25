import { StarIcon } from "./icons";

/** An award's name in gold, with its star. */
export default function AwardPill({ children }: { children: string }) {
  return (
    <span className="pill pill-gold rounded-md text-sm font-semibold">
      <StarIcon className="h-3.5 w-3.5" />
      <span>{children}</span>
    </span>
  );
}
