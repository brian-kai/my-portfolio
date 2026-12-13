import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

test("the Noto Sans TC subset input covers current site copy", async () => {
  const covered = new Set(await readFile("app/fonts/characters.txt", "utf8"));
  const missing = new Set<string>();
  for (const path of await readdir("app", { recursive: true })) {
    if (!/\.tsx?$/.test(path)) continue;
    for (const char of await readFile(`app/${path}`, "utf8")) {
      if (char.charCodeAt(0) > 127 && !covered.has(char)) missing.add(char);
    }
  }
  assert.equal([...missing].join(""), "", "Run python3 scripts/subset-font.py for new characters");
});
