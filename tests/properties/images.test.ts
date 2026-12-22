// The image optimizer reads the whole original before it answers the first request for a size, and 開啟原檔 in the viewer
// sends the original as it is. Six award scans were PNG files, 24 MB together and up to 1.4 bytes a pixel.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";

const measure: (image: Buffer) => { width: number; height: number } = createRequire(import.meta.url)("next/dist/compiled/image-size");
const app = new URL("../../app/", import.meta.url);

test("every image in app/ is stored in at most half a byte a pixel, so a photo or a scan is no PNG", async () => {
  const names = (await readdir(app, { recursive: true })).filter((name) => /\.(png|jpe?g|webp|avif)$/.test(name));
  const bytesPerPixel = await Promise.all(names.map(async (name) => {
    const image = await readFile(new URL(name, app));
    const { width, height } = measure(image);
    return { name, share: image.length / (width * height) };
  }));
  assert.ok(names.length > 20);
  assert.deepEqual(bytesPerPixel.filter(({ share }) => !(share <= 0.5)), []);
});
