// What an animation changes decides what it costs. The compositor moves and fades layers by itself;
// anything else has the main thread repaint, or lay out, the page for every frame. The status dot
// (a growing shadow) and the sidebar's rule (its width) did, until these rules were written down.
// tests/e2e/motion.e2e.mjs checks the same in the browser, pictures included.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { sourceFiles } from "../site-surface";

const composited = ["transform", "translate", "scale", "rotate", "opacity"];
/** A short answer to the pointer or the keyboard may also repaint one element, but not lay out. */
const answers = [...composited, "color", "background-color", "border-color", "box-shadow", "filter"];

const root = new URL("../../", import.meta.url);
const read = (file: string) => readFile(new URL(file, root), "utf8");
const styles = async () => {
  const files = (await readdir(new URL("app/", root), { recursive: true })).filter((file) => file.endsWith(".css"));
  return Promise.all(files.map(async (file) => ({ file, css: (await read(`app/${file}`)).replace(/\/\*[\s\S]*?\*\//g, "") })));
};
const others = (properties: string[], allowed: string[]) => properties.filter((property) => !allowed.includes(property));

test("what moves by itself only moves and fades: keyframes change transforms and opacity alone", async () => {
  const wrong: string[] = [];
  let seen = 0;
  for (const { file, css } of await styles()) {
    for (const [, name, steps] of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g)) {
      seen++;
      const properties = Array.from(steps.matchAll(/([\w-]+)\s*:/g), ([, property]) => property);
      wrong.push(...others(properties, [...composited, "animation-timing-function"]).map((property) => `${file}: ${name} animates ${property}`));
    }
  }
  for (const file of await sourceFiles()) {
    for (const [, keyframes] of (await read(file)).matchAll(/\.animate\(\s*(\[[^\]]*\]|\{[^}]*\})/g)) {
      seen++;
      const properties = Array.from(keyframes.matchAll(/(\w+)\s*:/g), ([, property]) => property);
      wrong.push(...others(properties, composited).map((property) => `${file}: animates ${property}`));
    }
  }
  assert.ok(seen >= 4, `only ${seen} animations found`);
  assert.deepEqual(wrong, []);
});

test("no transition lays the page out: they move, fade or repaint one element", async () => {
  const wrong: string[] = [];
  let seen = 0;
  for (const { file, css } of await styles()) {
    for (const [, list] of css.matchAll(/transition(?:-property)?:([^;}]+)/g)) {
      seen++;
      // One transition after another, each beginning with its property; commas inside cubic-bezier() are not between two.
      const properties = list.replace(/\([^()]*\)/g, "").replace(/!important/g, "").split(",").map((part) => part.trim().split(/\s+/)[0]);
      wrong.push(...others(properties, [...answers, "none"]).map((property) => `${file}: transition of ${property}`));
    }
  }
  for (const file of await sourceFiles()) {
    const source = await read(file);
    if (/\btransition-all\b/.test(source)) wrong.push(`${file}: transition-all`);
    for (const [, list] of source.matchAll(/\btransition-\[([^\]]+)\]/g)) {
      seen++;
      wrong.push(...others(list.split(","), answers).map((property) => `${file}: transition-[${property}]`));
    }
  }
  assert.ok(seen >= 15, `only ${seen} transitions found`);
  assert.deepEqual(wrong, []);
});
