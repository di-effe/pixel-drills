import type { Grader } from '../core/registry';

/** Spec: `{ w, h }` (the exercise canvas). Exports at 2x or 4x are the classic mistake, so say so. */
export const canvasSize: Grader = (img, spec) => {
  const w = Number(spec.w), h = Number(spec.h);
  if (img.width === w && img.height === h) return { pass: true, score: 1, messages: [`Canvas is ${w}×${h}, as required.`] };
  const messages = [`Canvas is ${img.width}×${img.height}, expected ${w}×${h}.`];
  if (img.width % w === 0 && img.height % h === 0 && img.width / w === img.height / h) {
    messages.push(`It looks scaled up ${img.width / w}×. Export at 1× (no scaling).`);
  }
  return { pass: false, score: 0, messages };
};
