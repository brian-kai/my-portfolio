const magnifier = "M14.6 9a5.6 5.6 0 1 1-11.2 0 5.6 5.6 0 0 1 11.2 0m-1.4 4.2L17 17";
const ring = "M17.5 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0";

const icons = {
  right: "M4 10h11m-4-4.5L15.5 10 11 14.5",
  external: "M6.5 13.5 14 6m-6 0h6v6",
  down: "M10 4v11m-4.5-4L10 15.5 14.5 11",
  up: "M10 15.5v-11M5.5 9 10 4.5 14.5 9",
  previous: "M12.5 4.5 7 10l5.5 5.5",
  next: "M7.5 4.5 13 10l-5.5 5.5",
  close: "m5 5 10 10m0-10L5 15",
  check: "m4.2 10.4 3.75 3.75 7.85-7.9",
  zoomIn: `${magnifier}M9 6.6v4.8M6.6 9h4.8`,
  zoomOut: `${magnifier}M6.6 9h4.8`,
  fit: "M4 8V4h4m4 0h4v4m0 4v4h-4m-4 0H4v-4",
  success: `${ring}M7 10.2l2 2 4-4.2`,
  error: `${ring}M7.5 7.5l5 5m0-5-5 5`,
  email: "M4.2 4.2h11.6a1.7 1.7 0 0 1 1.7 1.7v8.2a1.7 1.7 0 0 1-1.7 1.7H4.2a1.7 1.7 0 0 1-1.7-1.7V5.9a1.7 1.7 0 0 1 1.7-1.7M2.9 5.4l7.1 5.4 7.1-5.4",
  download: "M10 3.3v9.2m0 0L6.7 9.2m3.3 3.3 3.3-3.3m-9.1 6.6h11.6",
  menu: "M3.5 5.5h13M3.5 10h13M3.5 14.5h13",
};

export type IconName = keyof typeof icons;

/** The site's line icons, in the colour of the text around them. How they are drawn is in .icon (app/styles/buttons-accent.css). */
export default function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" data-icon={name} className={`icon ${className}`}>
      <path d={icons[name]} />
    </svg>
  );
}

/** Filled five-point star for award pills and medals. */
export function StarIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-icon="star" className={`shrink-0 ${className}`}>
      <path d="M10 2.2l2.35 4.76 5.25.76-3.8 3.7.9 5.23L10 14.18l-4.7 2.47.9-5.23-3.8-3.7 5.25-.76L10 2.2Z" />
    </svg>
  );
}
