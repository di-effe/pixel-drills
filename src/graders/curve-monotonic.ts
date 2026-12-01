import type { Grader } from '../core/registry';
import { findCurveBumps, traceCurve } from './analysis/curves';

/** Spec: `{ maxTurns?: number }` direction changes in the stretch lengths allowed, default 1 (an arc speeds up or slows down smoothly). */
export const curveMonotonic: Grader = (img, spec) => {
  const t = traceCurve(img);
  if (!t.ok) return { pass: false, score: 0, messages: [t.problem!], marks: t.problemPixels.map((p) => ({ ...p, kind: 'double' as const })) };
  const lengths = t.stretches.map((s) => s.length);
  const bumps = findCurveBumps(t, spec.maxTurns === undefined ? 1 : Number(spec.maxTurns));
  const messages = [`Stretches along the curve: ${lengths.join('-')}.`];
  if (bumps.length) messages.push(`${bumps.length} bump(s): ${bumps.map((b) => b.reason).join('; ')}. A smooth curve changes its run lengths gradually (3-2-1-1-2-3); a stretch that jumps back reads as a kink.`);
  return { pass: !bumps.length, score: bumps.length ? Math.max(0, 1 - bumps.length / Math.max(1, lengths.length - 2)) : 1, messages, marks: bumps.flatMap((b) => b.pixels.map((p) => ({ ...p, kind: 'jaggy' as const }))) };
};
