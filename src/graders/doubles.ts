import type { Grader } from '../core/registry';
import { findDoubles } from './analysis/lines';

/** Spec: `{ max?: number }` doubles (L-corners) tolerated, default 0. Meant for 1-px line exercises. */
export const doubles: Grader = (img, spec) => {
  const max = spec.max === undefined ? 0 : Number(spec.max);
  const found = findDoubles(img);
  const marks = found.map((p) => ({ ...p, kind: 'double' as const }));
  if (found.length <= max) return { pass: true, score: 1, messages: [`${found.length} double(s), at most ${max} allowed.`], marks };
  return {
    pass: false,
    score: Math.max(0, 1 - (found.length - max) / Math.max(1, found.length)),
    messages: [`${found.length} double(s) (allowed: ${max}). A double is a corner pixel that touches its line neighbours both sideways and up/down, so the line looks 2 px thick there. Remove the corner pixel.`],
    marks,
  };
};
