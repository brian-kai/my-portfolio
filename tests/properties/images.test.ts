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

// The browser measures an SVG's text for the size it is shown at: once when the file is there, at the drawing's own
// size, and again when it is first painted, which held up a slow phone for 60 ms. This way it measures it once.
test("a drawing has its labels measured once, whatever the size it is shown at", async () => {
  const names = (await readdir(app, { recursive: true })).filter((name) => name.endsWith(".svg"));
  const drawings = await Promise.all(names.map(async (name) => ({ name, source: await readFile(new URL(name, app), "utf8") })));
  const labelled = drawings.filter(({ source }) => source.includes("<text"));
  assert.ok(labelled.length > 0);
  for (const { name, source } of labelled) assert.match(source, /\stext \{[^}]*\btext-rendering: geometricPrecision;/, name);
});
