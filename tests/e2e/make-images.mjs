// Makes every image in every size, once, before the suites start: the first step of `npm run test:e2e`.
//
// `next start` makes a size when it is first asked for. If that browser leaves in the meantime, Next.js 16.2 never
// answers for this size again (it waits for a reply on the connection that is gone), and the suites leave
// pages all the time. Next.js 16.5.3 has it fixed. Vercel makes the images in another way.
import { readdir, readFile } from "node:fs/promises";
import { forEachOf, startServer } from "./harness.mjs";

const { sizes, qualities } = JSON.parse(await readFile(".next/images-manifest.json", "utf8")).images;
const files = (await readdir(".next/static/media")).filter((name) => /\.(?:avif|jpe?g|png|webp)$/.test(name));
const addresses = files.flatMap((name) =>
  sizes.flatMap((width) =>
    qualities.map((quality) => `/_next/image?${new URLSearchParams({ url: `/_next/static/media/${name}`, w: width, q: quality })}`),
  ),
);

const failures = [];
const server = await startServer(Number(process.env.E2E_IMAGES_PORT ?? 3098));
await forEachOf(addresses, async (address) => {
  const response = await fetch(server.baseUrl + address, { headers: { accept: "image/webp" } });
  await response.arrayBuffer();
  if (!response.ok) failures.push(`${response.status} ${address}`);
});
await server.stop();

if (addresses.length === 0 || failures.length > 0) {
  console.error(`${failures.length} of ${addresses.length} images could not be made:`, failures);
  process.exitCode = 1;
}
