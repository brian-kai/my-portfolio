// Where things move in images/llama-system-diagram.svg, in that picture's own units (1200 × 640), for
// the layer system-diagram.tsx lays over it. tests/properties/diagram.test.ts holds the two together.

/**
 * The straight stretches of its links: where each starts, the way it goes from there (degrees), how
 * far, and how far the link has already come.
 */
export const straights = [
  { x: 240, y: 319, turn: 0, length: 22, run: 0 },
  { x: 262, y: 319, turn: -90, length: 98, run: 22 },
  { x: 262, y: 319, turn: 90, length: 98, run: 0 },
  { x: 262, y: 215, turn: 0, length: 22, run: 0 },
  { x: 262, y: 425, turn: 0, length: 22, run: 0 },
  { x: 960, y: 320, turn: 0, length: 46, run: 0 },
];

/** The two curves into LLaMA 3, one the other's mirror image: @keyframes diagram-curve, down and up. */
export const curves = [
  { x: 698, y: 215, flip: 1 },
  { x: 698, y: 425, flip: -1 },
];

/** The cards in front of the glow; LLaMA 3 also covers where the curves end. */
export const cards = [
  { x: 738, y: 200, width: 222, height: 236, radius: 20 },
  { x: 284, y: 128, width: 414, height: 174, radius: 14 },
  { x: 284, y: 338, width: 414, height: 174, radius: 14 },
  { x: 1006, y: 206, width: 158, height: 224, radius: 14 },
  { x: 284, y: 532, width: 880, height: 76, radius: 14 },
];
