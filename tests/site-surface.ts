import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

async function walk(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const fullPath = path.join(directory, entry.name);
      return entry.isDirectory() ? walk(fullPath) : [fullPath];
    }),
  );
  return nested.flat();
}

const toPosix = (from: string, file: string) => path.relative(from, file).split(path.sep).join("/");

/** The app's own TypeScript, e.g. "app/layout.tsx" and "lib/ui.ts". */
export async function sourceFiles(): Promise<string[]> {
  const nested = await Promise.all(["app", "components", "lib"].map((directory) => walk(path.join(root, directory))));
  return nested.flat().map((file) => toPosix(root, file)).filter((file) => /\.tsx?$/.test(file)).sort();
}

/** Page routes of the App Router, e.g. "/" and "/conference". */
export async function pageRoutes(): Promise<string[]> {
  const appDirectory = path.join(root, "app");
  const routes = new Set<string>();
  for (const file of (await walk(appDirectory)).map((file) => toPosix(appDirectory, file))) {
    if (!/(^|\/)page\.(tsx|ts|jsx|js|mdx)$/.test(file)) continue;
    const segments = path.posix.dirname(file).split("/").filter((segment) => segment !== "." && !/^\(.*\)$/.test(segment));
    if (segments.some((segment) => segment.startsWith("_"))) continue;
    routes.add(`/${segments.join("/")}`);
  }
  return [...routes].sort();
}

/**
 * Every URL path the site serves from its source tree: pages, metadata routes, public files,
 * imported images (served from /_next/static/media) and the framework's own asset paths.
 */
export async function siteSurfacePaths(): Promise<string[]> {
  const appDirectory = path.join(root, "app");
  const publicDirectory = path.join(root, "public");
  const appFiles = (await walk(appDirectory)).map((file) => toPosix(appDirectory, file));
  const surface = new Set(await pageRoutes());

  for (const file of appFiles) {
    const directory = path.posix.dirname(file) === "." ? "" : `/${path.posix.dirname(file)}`;
    const name = path.posix.basename(file);
    if (/^(opengraph-image|twitter-image|icon|apple-icon)\.(tsx|ts|jsx|js)$/.test(name)) {
      surface.add(`${directory}/${name.replace(/\.[^.]+$/, "")}`);
    } else if (/^(opengraph-image|twitter-image|icon|apple-icon|favicon)\.(png|jpe?g|gif|ico|svg)$/.test(name)) {
      surface.add(`${directory}/${name}`);
    } else if (name === "sitemap.ts") {
      surface.add(`${directory}/sitemap.xml`);
    } else if (name === "robots.ts") {
      surface.add(`${directory}/robots.txt`);
    }
    if (/\.(png|jpe?g|webp|gif|svg|avif)$/.test(name)) {
      surface.add(`/_next/static/media/${name.replace(/(\.[^.]+)$/, ".0a1b2c3d$1")}`);
    }
  }

  for (const file of await walk(publicDirectory)) {
    surface.add(`/${toPosix(publicDirectory, file)}`);
  }

  for (const asset of [
    "/_next/static/chunks/app/page-0a1b2c3d.js",
    "/_next/static/chunks/webpack-0a1b2c3d.js",
    "/_next/static/css/0a1b2c3d.css",
    "/_next/static/media/0a1b2c3d-s.p.woff2",
    "/_next/image",
  ]) {
    surface.add(asset);
  }

  return [...surface].sort();
}
