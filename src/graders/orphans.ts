import type { Grader } from '../core/registry';
import { orphanPixels } from './analysis/clusters';

/** Spec: `{ max?: number }` orphans tolerated (default 0). Marks every orphan for the overlay. */
export const orphans: Grader = (img, spec) => {
  const max = spec.max === undefined ? 0 : Number(spec.max);
  const found = orphanPixels(img);
  const marks = found.map((p) => ({ ...p, kind: 'orphan' as const }));
  if (found.length <= max) return { pass: true, score: 1, messages: [`${found.length} orphan pixel(s), at most ${max} allowed.`], marks };
  return {
    pass: false,
    score: Math.max(0, 1 - (found.length - max) / Math.max(1, found.length)),
    messages: [`${found.length} orphan pixel(s) (allowed: ${max}). An orphan differs from all 8 neighbours; merge it into a cluster or remove it.`],
    marks,
  };
};
