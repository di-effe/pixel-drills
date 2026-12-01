import type { Grader } from '../core/registry';
import { bandingScore } from './analysis/banding';
import { estimateLight } from './analysis/light';

/**
 * Spec: `{ maxScore?: 0.3, region? }`. Fails when the colour bands run parallel to the outline
 * instead of following the light. Best on round forms; see `bandingScore` for limits.
 */
export const banding: Grader = (img, spec) => {
  const max = spec.maxScore === undefined ? 0.3 : Number(spec.maxScore);
  const score = bandingScore(img, spec.region as never);
  const pass = score <= max;
  const pillowLike = !pass && estimateLight(img, spec.region as never).pillow > 0.6;
  return {
    pass, score: 1 - score,
    messages: [pass
      ? `Banding score ${score.toFixed(2)} (limit ${max}): the tones follow the light, not the outline.`
      : pillowLike
        ? `Banding score ${score.toFixed(2)} (limit ${max}): the tones form rings around the centre. That's pillow shading; shade from the lamp side instead.`
        : `Banding score ${score.toFixed(2)} (limit ${max}): the colour bands run parallel to the outline. Let the tones follow the light: the terminator should cross the form, not trace its edge.`],
  };
};
