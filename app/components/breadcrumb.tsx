import Link from "next/link";
import { detailPages, wayBack, type DetailPath } from "../detail-pages";

/** Home / the section the page belongs to / the page itself. */
export default function Breadcrumb({ path, className }: { path: DetailPath; className?: string }) {
  const { label, section } = wayBack(path);
  const page = detailPages[path];
  const steps = [
    { label: "Home", href: "/" },
    { label, href: section },
    { label: "crumb" in page ? page.crumb : page.title },
  ] as const;

  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        {steps.map((step, index) => (
          <li key={step.label} className="inline-flex items-center gap-2">
            {index > 0 ? (
              <span aria-hidden="true" className="select-none font-mono text-sm text-ink-muted">
                /
              </span>
            ) : null}
            {"href" in step ? (
              <Link
                href={step.href}
                className="inline-flex min-h-6 items-center rounded-sm text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-[rgb(var(--accent))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--accent))]"
              >
                {step.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-sm font-medium text-ink">
                {step.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
