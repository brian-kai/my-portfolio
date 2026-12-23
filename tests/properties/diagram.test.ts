// The system diagram moves in two places: in its own file, which the viewer opens, and in the layers
// app/llama-marketing-system/system-diagram.tsx puts under and over it on the page. A link moved in one
// and not in the other would leave dots running beside it.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import fc from "fast-check";
import { curves, glow, straights } from "../../app/llama-marketing-system/diagram-motion";

const root = new URL("../../", import.meta.url);
const [picture, styles, layers] = await Promise.all(
  ["app/llama-marketing-system/images/llama-system-diagram.svg", "app/styles/surfaces-motion.css", "app/llama-marketing-system/system-diagram.tsx"].map((file) =>
    readFile(new URL(file, root), "utf8"),
  ),
);

type Point = [x: number, y: number];

/** The picture's running dots, path.flow, stretch by stretch: two points for a straight one, four for a curve. */
function links(): Point[][] {
  const d = picture.match(/<path class="flow" d="([^"]+)"/)?.[1] ?? "";
  const stretches: Point[][] = [];
  let at: Point = [0, 0];
  for (const [, command, rest] of d.matchAll(/([MHVC])([^MHVC]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    if (command === "M") {
      at = [n[0], n[1]];
      continue;
    }
    const points: Point[] = command === "H" ? [[n[0], at[1]]] : command === "V" ? [[at[0], n[0]]] : [[n[0], n[1]], [n[2], n[3]], [n[4], n[5]]];
    stretches.push([at, ...points]);
    at = points[points.length - 1];
  }
  return stretches;
}

const onCurve = ([a, b, c, d]: Point[], t: number): Point =>
  [0, 1].map((i) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t ** 2 * c[i] + t ** 3 * d[i]) as Point;
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The stops of @keyframes diagram-curve on the way, [share of the cycle, x, y]. */
const stops = Array.from(
  styles.match(/@keyframes diagram-curve \{([\s\S]*?)\n\}/)?.[1].matchAll(/^\s*([\d.]+)% \{ transform: translate\(([-\d.]+)px, ([-\d.]+)px\)/gm) ?? [],
  ([, share, x, y]) => [Number(share) / 100, Number(x), Number(y)] as const,
);

test("the running dots over the picture take its links, every straight stretch and both curves", () => {
  const drawn = links();
  const round = (points: Point[]) => points.map((point) => point.map((n) => Math.round(n * 100) / 100).join(",")).join(" ");
  // A stretch that goes on from another one of its link has come as far as that one is long.
  for (const { x, y, run } of straights) {
    const before = drawn.find(([, end], i) => drawn[i + 1] && round([end]) === round([[x, y]]) && round([drawn[i + 1][0]]) === round([end]));
    if (run) assert.equal(run, before && distance(before[0], before[1]));
  }
  const laid = straights.map(({ x, y, turn, length }): Point[] => {
    const angle = (turn * Math.PI) / 180;
    return [[x, y], [x + length * Math.cos(angle), y + length * Math.sin(angle)]];
  });
  assert.deepEqual(laid.map(round).sort(), drawn.filter((points) => points.length === 2).map(round).sort());
  assert.deepEqual(
    curves.map(({ x, y, flip }) => round([[x, y], [x + 40, y + 70 * flip]])),
    drawn.filter((points) => points.length === 4).map(([start, , , end]) => round([start, end])),
  );
});

test("a dot on a curve stays on it, within half a unit, all the way and at an even pace", () => {
  const drawn = links().filter((points) => points.length === 4);
  const end = stops[stops.length - 1][0];
  assert.ok(stops.length >= 8 && stops[0][0] === 0);
  fc.assert(
    fc.property(fc.constantFrom(...curves.keys()), fc.double({ min: 0, max: 1, noNaN: true }), (index, progress) => {
      const { x, y, flip } = curves[index];
      const time = progress * end;
      const next = Math.max(1, stops.findIndex(([share]) => share >= time));
      const [[t0, x0, y0], [t1, x1, y1]] = [stops[next - 1], stops[next]];
      const part = (time - t0) / (t1 - t0);
      const dot: Point = [x + x0 + (x1 - x0) * part, y + flip * (y0 + (y1 - y0) * part)];

      const steps = Array.from({ length: 401 }, (_, i) => onCurve(drawn[index], i / 400));
      const nearest = steps.reduce((best, point, i) => (distance(point, dot) < distance(steps[best], dot) ? i : best), 0);
      assert.ok(distance(steps[nearest], dot) < 0.5, `${distance(steps[nearest], dot)} off the link`);
      const lengths = steps.map((point, i) => (i ? distance(steps[i - 1], point) : 0));
      const sum = (to: number) => lengths.slice(0, to + 1).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(sum(nearest) / sum(400) - progress) < 0.02, `at ${sum(nearest) / sum(400)} of the way after ${progress} of the time`);
    }),
  );
});

test("the glow under the picture is the picture's own, and shows through it where it did", () => {
  const attribute = (tag: string, name: string) => tag.match(new RegExp(` ${name}="([^"]+)"`))?.[1];
  const shapes = Array.from(picture.slice(picture.indexOf("</defs>")).matchAll(/<(?:rect|circle) [^>]*>/g), ([tag]) => tag);
  const [ground, , pulse, ...rest] = shapes; // the second is the grid

  // The picture leaves out its ground and glow on the page, and the layer under it has both.
  assert.match(picture, /\(prefers-reduced-motion: no-preference\) \{ :target \.ground, :target \.pulse, :target \.flow \{ display: none; \} \}/);
  assert.deepEqual([ground, pulse].map((tag) => attribute(tag, "class")), ["ground", "pulse"]);
  assert.ok(layers.includes(`-z-10 bg-[${attribute(ground, "fill")}]`), `the ground is ${attribute(ground, "fill")}`);
  assert.deepEqual(glow, { cx: Number(attribute(pulse, "cx")), cy: Number(attribute(pulse, "cy")), r: Number(attribute(pulse, "r")) });
  const stops = (source: string) => Array.from(source.replaceAll("stop-", "stop").matchAll(/<stop offset="([^"]+)" stopcolor="([^"]+)" stopopacity="([^"]+)"/gi), ([, ...stop]) => stop);
  assert.deepEqual(stops(layers), stops(picture.slice(picture.indexOf('id="coreGlow"'), picture.indexOf('id="coreFill"'))));

  // The cards it reaches cover it: each has a fill, and one that lets nothing through.
  const cards = rest.filter((tag) => {
    const [x, y, width, height] = ["x", "y", "width", "height"].map((name) => Number(attribute(tag, name)));
    const reach = Math.hypot(glow.cx - Math.min(Math.max(glow.cx, x), x + width), glow.cy - Math.min(Math.max(glow.cy, y), y + height));
    return width > 150 && reach < glow.r * 1.06;
  });
  assert.equal(cards.length, 5);
  for (const card of cards) {
    const fill = attribute(card, "fill") ?? picture.match(new RegExp(`\\.${attribute(card, "class")} \\{ fill: ([^;]+);`))?.[1] ?? "";
    const colours = fill.startsWith("url(") ? (picture.split(`id="${fill.slice(5, -1)}"`)[1]?.split("</linearGradient>")[0] ?? "").match(/<stop [^>]*>/g) : [fill];
    assert.ok(!/fill-opacity/.test(card) && colours?.length, `${card} has no fill`);
    for (const colour of colours) assert.match(colour, /#[0-9a-f]{6}(?![0-9a-f])(?!.*stop-opacity)/, card);
  }
});
