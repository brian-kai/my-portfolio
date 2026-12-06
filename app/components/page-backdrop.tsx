type PageBackdropProps = {
  theme?: "emerald" | "amber";
};

export default function PageBackdrop({ theme = "emerald" }: PageBackdropProps) {
  const isAmber = theme === "amber";

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className={
          isAmber
            ? "absolute inset-0 bg-[linear-gradient(180deg,#0a0806_0%,#0e0b08_48%,#120e09_100%)]"
            : "absolute inset-0 bg-[linear-gradient(180deg,#070b0e_0%,#090e13_48%,#0b1116_100%)]"
        }
      />
      <div
        className={
          isAmber
            ? "absolute inset-0 bg-[radial-gradient(ellipse_55%_44%_at_18%_14%,rgba(245,158,11,0.11),transparent_68%),radial-gradient(ellipse_45%_36%_at_86%_10%,rgba(252,211,77,0.06),transparent_64%)]"
            : "absolute inset-0 bg-[radial-gradient(ellipse_55%_44%_at_18%_14%,rgba(16,185,129,0.09),transparent_68%),radial-gradient(ellipse_45%_36%_at_86%_10%,rgba(245,158,11,0.055),transparent_64%)]"
        }
      />
      <svg className="absolute inset-0 h-full w-full opacity-[0.03]" aria-hidden="true">
        <filter id="studio-backdrop-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#studio-backdrop-grain)" />
      </svg>
      <div
        className={`absolute inset-x-0 top-16 h-px bg-gradient-to-r from-transparent to-transparent ${
          isAmber ? "via-amber-300/35" : "via-emerald-300/35"
        }`}
      />
    </div>
  );
}
