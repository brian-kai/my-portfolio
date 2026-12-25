import { medalTones, type LlamaAward } from "../llama-awards";
import Icon, { StarIcon } from "./icons";

/** An award's place (1, 2, 3, ★, ✓) on a disc in its metal. The text beside it says the same in words. */
export default function Medal({ medal, tone, className }: Pick<LlamaAward, "medal" | "tone"> & { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${medalTones[tone].medal} ${className}`}
    >
      {medal === "★" ? (
        <StarIcon className="h-[1em] w-[1em]" />
      ) : medal === "✓" ? (
        <Icon name="check" className="h-[1em] w-[1em]" />
      ) : (
        medal
      )}
    </span>
  );
}
