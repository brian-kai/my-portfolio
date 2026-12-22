import type { ReactNode } from "react";

type StatusBadgeProps = {
  text: ReactNode;
  className?: string;
};

export default function StatusBadge({ text, className = "" }: StatusBadgeProps) {
  return (
    <div
      className={`status-pill inline-flex max-w-full items-center gap-2.5 rounded-full px-3.5 py-1.5 text-sm font-medium text-ink ${className}`.trim()}
    >
      <span className="status-dot shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
