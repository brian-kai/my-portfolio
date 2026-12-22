import type { MetadataRoute } from "next";
import { detailPages } from "./detail-pages";
import { siteUrl } from "./site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const details = Object.entries(detailPages).map(([path, { changeFrequency, priority }]) => ({
    url: `${siteUrl}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
  return [{ url: siteUrl, lastModified, changeFrequency: "monthly", priority: 1 }, ...details];
}
