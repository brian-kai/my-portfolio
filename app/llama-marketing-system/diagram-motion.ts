// Where things move in images/llama-system-diagram.svg, in that picture's own units (1200 × 640), for
// the layers system-diagram.tsx puts under and over it. tests/properties/diagram.test.ts holds them together.

/**
 * The straight stretches of its links: where each starts, the way it goes from there (degrees), how
 * far, and how far the link has already come.
 */
export const straights = [
  { x: 240, y: 319, turn: 0, length: 22, run: 0 },
  { x: 262, y: 319, turn: -90, length: 104, run: 22 },
  { x: 262, y: 319, turn: 90, length: 106, run: 0 },
  { x: 262, y: 215, turn: 0, length: 22, run: 0 },
  { x: 262, y: 425, turn: 0, length: 22, run: 0 },
  { x: 960, y: 320, turn: 0, length: 46, run: 0 },
];

/** The two curves into LLaMA 3, one the other's mirror image: @keyframes diagram-curve, down and up. */
export const curves = [
  { x: 698, y: 215, flip: 1 },
  { x: 698, y: 425, flip: -1 },
];

/** The glow behind LLaMA 3. */
export const glow = { cx: 849, cy: 318, r: 230 };
