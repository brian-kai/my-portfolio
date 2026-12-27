// Checked by tsc only. A widened link type would make its @ts-expect-error fail.
import type { DetailPath } from "../app/detail-pages";
import type { Href, HomeSection } from "../app/site-links";

declare function link(href: Href): void;
declare function section(href: HomeSection): void;
declare function detail(href: DetailPath): void;

// @ts-expect-error -- unknown page
link("/confrence");
// @ts-expect-error -- unknown page with a fragment
link("/confrence#awards");
// @ts-expect-error -- unknown public file
link("/file/Huang_Kai-Chun_CV.pdf");
// @ts-expect-error -- unknown homepage section
section("#certificate");
// @ts-expect-error -- the homepage is not a detail page
detail("/");
