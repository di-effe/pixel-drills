import type { Grader } from '../core/registry';
import { extractPalette } from './analysis/palette';

/** Spec: `{ colours: string[] }` as `#rrggbb` (the exercise loader resolves palette files into this). */
export const paletteSubset: Grader = (img, spec) => {
  const allowed = new Set(((spec.colours as string[]) ?? []).map((c) => c.toLowerCase()));
  const used = extractPalette(img);
  const bad = used.filter((c) => !allowed.has(c.hex));
  if (!bad.length) return { pass: true, score: 1, messages: [`All ${used.length} colours are from the palette.`] };
  const badPixels = bad.reduce((n, c) => n + c.count, 0);
  const total = used.reduce((n, c) => n + c.count, 0);
  return {
    pass: false,
    score: 1 - badPixels / total,
    messages: [`${bad.length} colour(s) outside the palette: ${bad.map((c) => c.hex).join(', ')}.`],
  };
};
