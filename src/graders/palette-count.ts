import type { Grader } from '../core/registry';
import { colourCount } from './analysis/palette';

/** Spec: `{ max?: number, min?: number }`. Transparency doesn't count as a colour. */
export const paletteCount: Grader = (img, spec) => {
  const n = colourCount(img);
  const max = spec.max === undefined ? Infinity : Number(spec.max);
  const min = spec.min === undefined ? 0 : Number(spec.min);
  if (n > max) return { pass: false, score: max / n, messages: [`${n} colours used, at most ${max} allowed.`] };
  if (n < min) return { pass: false, score: n / min, messages: [`${n} colours used, at least ${min} expected.`] };
  return { pass: true, score: 1, messages: [`${n} colours used.`] };
};
