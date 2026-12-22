// The system diagram moves in two places: in its own file, which the viewer opens, and in the layer
// app/llama-marketing-system/system-diagram.tsx lays over it on the page. A link moved in one and
// not in the other would leave dots running beside it.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import fc from "fast-check";
import { cards, curves, straights } from "../../app/llama-marketing-system/diagram-motion";

const root = new URL("../../", import.meta.url);
const [picture, styles] = await Promise.all(
  ["app/llama-marketing-system/images/llama-system-diagram.svg", "app/styles/surfaces-motion.css"].map((file) => readFile(new URL(file, root), "utf8")),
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

test("the glow over the picture leaves out the cards it lies behind", () => {
  // Every card in the picture that the glow reaches, in front of it.
  const glow = picture.match(/<circle class="pulse" cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/)?.slice(1).map(Number) ?? [];
  const attribute = (tag: string, name: string) => Number(tag.match(new RegExp(` ${name}="([\\d.]+)"`))?.[1]);
  const inFront = Array.from(picture.slice(picture.indexOf('class="pulse"')).matchAll(/<rect [^>]*>/g), ([tag]) => ({
    x: attribute(tag, "x"), y: attribute(tag, "y"), width: attribute(tag, "width"), height: attribute(tag, "height"), radius: attribute(tag, "rx"),
  })).filter(({ x, y, width, height }) => {
    const [cx, cy, r] = glow;
    return width > 150 && Math.hypot(cx - Math.min(Math.max(cx, x), x + width), cy - Math.min(Math.max(cy, y), y + height)) < r * 1.06;
  });
  const sorted = (list: typeof cards) => [...list].sort((a, b) => a.x - b.x || a.y - b.y);
  assert.deepEqual(sorted(cards), sorted(inFront));
});
