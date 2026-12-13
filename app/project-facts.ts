// The September 2026 panorama records 88 unarchived workflows, 36 disabled.
// Keep the raw results here and derive the labels and deltas where they are displayed.
export const automation = {
  workflows: 52,
  platforms: 4,
  before: 30,
  after: 2,
  success: 97.1,
  posts: 128,
  views: "22,761",
} as const;
export const minutes = `${automation.before} → ${automation.after}`;

export const accuracy = { before: 88.13, after: 92.76, sentences: "73,828", pairs: "69,476" } as const;
export const gain = (accuracy.after - accuracy.before).toFixed(2);

// CIIE 2025 paper version, as printed on the research poster.
export const generation = {
  bleu3: { metric: "BLEU-3", ours: 18.92, base: 14.95 },
  bleu4: { metric: "BLEU-4", ours: 14.44, base: 11.41 },
  meteor: { metric: "METEOR", ours: 23.62, base: 14.44 },
} as const;
export const relativeGain = ({ ours, base }: { ours: number; base: number }) =>
  `${Math.round((ours / base - 1) * 100)}%`;
export const human = { fluency: 0.89, relevance: 0.80 } as const;
export const essay = { f1: "0.79", scc: "0.790", pcc: "0.749" } as const;
