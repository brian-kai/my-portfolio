"use client";

import PageReveal from "./page-reveal";

/** Thin wrapper delegating homepage scroll reveals to the shared PageReveal engine. */
export default function HomeMotion() {
  return <PageReveal rootSelector="#portfolio-home" />;
}
