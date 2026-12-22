import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const again = "Run python3 scripts/subset-font.py";
const sources = await Promise.all(
  (await readdir("app", { recursive: true }))
    .filter((path) => /\.(tsx?|css)$/.test(path))
    .map(async (path) => ({ path, text: await readFile(`app/${path}`, "utf8") })),
);

test("the fonts were cut with every character of the site's own text", async () => {
  const covered = new Set(await readFile("app/fonts/characters.txt", "utf8"));
  const missing = new Set<string>();
  for (const { path, text } of sources) {
    if (path.endsWith(".css")) continue;
    const written = text.replace(/\\u([0-9a-f]{4})/gi, (_, code: string) => String.fromCharCode(Number.parseInt(code, 16)));
    for (const char of written) if (char.charCodeAt(0) > 127 && !covered.has(char)) missing.add(char);
  }
  assert.deepEqual([...missing], [], `${again} for new characters`);
});

// A browser draws a weight that a font lacks in the nearest one it has.
test("the fonts have every weight the site sets", () => {
  const named = { thin: 100, extralight: 200, light: 300, normal: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 };
  const layout = sources.find(({ path }) => path === "layout.tsx")!.text;
  const ranges = Array.from(layout.matchAll(/weight: "(\d+) (\d+)"/g), ([, from, to]) => [Number(from), Number(to)]);
  assert.equal(ranges.length, 3);
  let set = 0;
  for (const { path, text } of sources) {
    const classes = Array.from(text.matchAll(/\bfont-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)\b/g), ([, name]) => named[name as keyof typeof named]);
    const declared = Array.from(text.matchAll(/font-weight:\s*(\d+)/g), ([, weight]) => Number(weight));
    for (const weight of [...classes, ...declared]) {
      set++;
      for (const [from, to] of ranges) assert.ok(weight >= from && weight <= to, `${path} sets ${weight}: change the weights in scripts/subset-font.py and app/layout.tsx. ${again}`);
    }
  }
  assert.ok(set > 0);
});
