import type { Route } from "next";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { isSafeHref } from "../lib/security";
import { isExternalHref } from "../lib/ui";
import type { Href } from "./site-links";

type SmartLinkProps = Omit<ComponentProps<"a">, "href"> & { href: Href; children: ReactNode };

/**
 * next/link prefetches whatever it points at, so a PDF behind a <Link> is downloaded
 * as soon as the link scrolls into view. Plain anchors keep files out of that path.
 */
export default function SmartLink({ href, children, ...rest }: SmartLinkProps) {
  if (!isSafeHref(href)) {
    const { className, id, style, title, "aria-label": ariaLabel } = rest;
    return (
      <span className={className} id={id} style={style} title={title} aria-label={ariaLabel}>
        {children}
      </span>
    );
  }

  if (isExternalHref(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  }

  if (/^mailto:/i.test(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href as Route} {...rest}>
      {children}
    </Link>
  );
}
