import type { Grader } from '../core/registry';
import { estimateLight } from './analysis/light';

/** Spec: `{ maxScore?: 0.4, region? }`. Fails when brightness follows distance from the centre more than any light direction. */
export const pillow: Grader = (img, spec) => {
  const max = spec.maxScore === undefined ? 0.4 : Number(spec.maxScore);
  const { pillow: score } = estimateLight(img, spec.region as never);
  const pass = score <= max;
  return {
    pass, score: 1 - score,
    messages: [pass
      ? `Pillow-shading score ${score.toFixed(2)} (limit ${max}): the shading follows a light direction.`
      : `Pillow-shading score ${score.toFixed(2)} (limit ${max}): brightness follows distance from the centre, not a light source. Put the highlight toward the lamp and the core shadow on the far side.`],
  };
};
