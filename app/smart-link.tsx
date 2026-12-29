import type { Route } from "next";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { isExternalHref } from "../lib/ui";
import type { Href } from "./site-links";

type SmartLinkProps = Omit<ComponentProps<"a">, "href"> & { href: Href; children: ReactNode };

/**
 * next/link prefetches whatever it points at, so a PDF behind a <Link> is downloaded
 * as soon as the link scrolls into view. Plain anchors keep files out of that path.
 */
export default function SmartLink({ href, children, ...rest }: SmartLinkProps) {
  if (isExternalHref(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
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
