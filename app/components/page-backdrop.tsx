type PageBackdropProps = {
  theme?: "emerald" | "amber";
  /** The hairline under the fixed nav bar: "below-lg" on a page whose bar is hidden from lg up. */
  navLine?: "always" | "below-lg";
};

export default function PageBackdrop({ theme = "emerald", navLine = "always" }: PageBackdropProps) {
  const isAmber = theme === "amber";

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className={
          isAmber
            ? "absolute inset-0 bg-[linear-gradient(180deg,#0b0a09_0%,#0e0c0a_55%,#0b0a09_100%)]"
            : "absolute inset-0 bg-[linear-gradient(180deg,#09090b_0%,#0c0c0f_55%,#09090b_100%)]"
        }
      />
      <div
        className={
          isAmber
            ? "absolute inset-0 bg-[radial-gradient(ellipse_75%_42%_at_50%_-8%,rgb(245_196_81/0.06),transparent_70%),radial-gradient(ellipse_48%_32%_at_18%_0%,rgb(253_224_128/0.028),transparent_68%)]"
            : "absolute inset-0 bg-[radial-gradient(ellipse_75%_42%_at_50%_-8%,rgb(52_211_153/0.055),transparent_70%),radial-gradient(ellipse_48%_32%_at_18%_0%,rgb(110_231_183/0.025),transparent_68%)]"
        }
      />
      <div
        className={`absolute inset-x-0 top-16 h-px bg-gradient-to-r from-transparent to-transparent ${
          isAmber ? "via-[#f5c451]/20" : "via-[#34d399]/20"
        } ${navLine === "below-lg" ? "lg:hidden" : ""}`}
      />
    </div>
  );
}
