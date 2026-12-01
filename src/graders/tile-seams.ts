import type { Grader } from '../core/registry';
import { tileSeams } from './analysis/tiles';

/** Spec: `{ maxBreaks?: number }` seam breaks tolerated, default 0. The tile must be fully opaque. */
export const tileSeamsGrader: Grader = (img, spec) => {
  const max = spec.maxBreaks === undefined ? 0 : Number(spec.maxBreaks);
  const r = tileSeams(img);
  const breaks = r.horizontal.length + r.vertical.length;
  const marks = [...r.horizontal, ...r.vertical].flat().map((p) => ({ ...p, kind: 'other' as const }));
  if (r.transparent.length) return { pass: false, score: 0, messages: [`${r.transparent.length} transparent pixel(s): a tile has to be fully opaque to repeat.`], marks: r.transparent.map((p) => ({ ...p, kind: 'other' as const })) };
  if (breaks <= max) return { pass: true, score: 1, messages: [`${breaks} seam break(s), at most ${max} allowed.`], marks };
  const parts = [r.horizontal.length ? `${r.horizontal.length} on the left/right join` : '', r.vertical.length ? `${r.vertical.length} on the top/bottom join` : ''].filter(Boolean);
  return { pass: false, score: Math.max(0, 1 - (breaks - max) / breaks), messages: [`${breaks} seam break(s): ${parts.join(', ')}. Opposite edges must continue into each other; check the 3×3 repeat.`], marks };
};
