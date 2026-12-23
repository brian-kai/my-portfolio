import type { StaticImageData } from "next/image";
import type { ReactNode } from "react";
import LightboxImage from "../lightbox-image";

type HeroPhotoProps = {
  image: StaticImageData;
  alt: string;
  amber?: boolean;
  /** The caption. */
  children: ReactNode;
};

/** The photo beside a page's introduction, its caption on a shade along the bottom. It opens in the viewer. */
export default function HeroPhoto({ image, alt, amber, children }: HeroPhotoProps) {
  return (
    <figure className={`surface-panel bg-cell ${amber ? "border-amber-200/20" : ""}`}>
      <LightboxImage
        image={image}
        alt={alt}
        look="photo"
        rounded="rounded-2xl"
        priority
        sizes="(min-width: 1024px) 540px, calc(100vw - 42px)"
      />
      <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 rounded-b-2xl bg-gradient-to-t from-canvas via-canvas/68 to-transparent px-5 pb-3.5 pt-12 text-sm font-semibold text-ink">
        {children}
      </figcaption>
    </figure>
  );
}
