import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import { hsvToRgb, rgbToHex } from '../render/colour';
import type { FormId } from '../render/forms';
import { buildRamp } from '../render/ramp';
import { LIGHT_NAMES, type ShadingError } from '../render/shading';
import type { ImageRef } from '../render/image-ref';
import { lightImage, type LightDirectionPayload } from './light-direction';

/**
 * Generator `shading-spot-error`: one shaded form, the learner names its mistake
 * (or says there is none). Question type: `spot-error`.
 */

export type SpotErrorId = 'none' | 'pillow' | 'castWrong' | 'mixedHighlight' | 'banding' | 'reflectedTooBright' | 'noCoreShadow';

export interface SpotErrorPayload {
  image: ImageRef;
  options: { id: SpotErrorId; label: string }[];
}

const LABELS: Record<SpotErrorId, string> = {
  none: 'No error: this is lit correctly',
  pillow: 'Pillow shading',
  castWrong: 'Cast shadow on the wrong side',
  mixedHighlight: 'A second highlight from the wrong side',
  banding: 'Banding',
  reflectedTooBright: 'Reflected light too bright',
  noCoreShadow: 'Missing core shadow',
};

/** Which errors appear at each difficulty (cumulative). */
const ERRORS_BY_DIFFICULTY: Record<number, SpotErrorId[]> = {
  1: ['none', 'pillow', 'castWrong'],
  2: ['none', 'pillow', 'castWrong', 'noCoreShadow'],
  3: ['none', 'pillow', 'castWrong', 'noCoreShadow', 'mixedHighlight'],
  4: ['none', 'pillow', 'castWrong', 'noCoreShadow', 'mixedHighlight', 'banding'],
  5: ['none', 'pillow', 'castWrong', 'noCoreShadow', 'mixedHighlight', 'banding', 'reflectedTooBright'],
};

const RENDER_ERROR: Record<SpotErrorId, ShadingError | undefined> = {
  none: undefined, pillow: 'pillow', castWrong: 'castWrong', mixedHighlight: 'mixed',
  banding: 'banding', reflectedTooBright: 'reflectedTooBright', noCoreShadow: 'noCoreShadow',
};

const SHAPES: Record<number, FormId[]> = {
  1: ['sphere'],
  2: ['sphere', 'cube'],
  3: ['sphere', 'cube', 'cylinder'],
  4: ['sphere', 'cube', 'cylinder', 'cone'],
  5: ['sphere', 'cube', 'cylinder', 'cone', 'torus'],
};

/** Lamp indices where the error is actually visible. See ShadingError docs. */
const DIRS_FOR: Partial<Record<SpotErrorId, number[]>> = {
  castWrong: [1, 2, 6, 7],
};

/** Lamps for which the core shadow is dark enough that removing it shows, per form. */
const NO_CORE_DIRS: Record<FormId, number[]> = {
  sphere: [0, 1, 2, 3, 4, 5, 6, 7],
  torus: [0, 1, 2, 3, 4, 5, 6, 7],
  cylinder: [1, 2, 3, 4, 5, 6, 7],
  cone: [2, 3, 5, 6],
  cube: [2, 3, 4, 5, 6],
};

/** Lamps for which the stray 'mixed' highlight is visible, per form (checked by render diff, see tests). */
const MIXED_DIRS: Record<FormId, number[]> = {
  sphere: [1, 2, 3, 5, 6, 7],
  torus: [1, 2, 3, 5, 6, 7],
  cone: [1, 2, 6, 7],
  cube: [2, 6],
  cylinder: [2, 6],
};

export const shadingSpotError: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const errors = (params.errors as SpotErrorId[] | undefined) ?? ERRORS_BY_DIFFICULTY[difficulty]!;
  const shapes = (params.shapes as FormId[] | undefined) ?? SHAPES[difficulty]!;
  const lowContrast = (params.lowContrast as boolean | undefined) ?? difficulty >= 5;

  // "none" is one answer among several, so it shows up about 1 time in `errors.length`.
  const err = rng.pick(errors);
  // Reflected light shows up reliably only on the sphere at 32 px (other forms miss it for some lamps).
  const form = err === 'reflectedTooBright' ? 'sphere' : rng.pick(shapes);

  const hue = rng.int(0, 359);
  const hueShift = rng.int(0, 30) * (rng.chance(0.5) ? 1 : -1);
  const base = hsvToRgb([hue, 0.45 + rng.next() * 0.4, 0.7]);
  const ramp = buildRamp({
    base, steps: 6, hueShift,
    valueRange: lowContrast ? [0.3 + rng.next() * 0.1, 0.8] : [0.14, 1],
  }).map(rgbToHex);
  const stageHue = (hue + rng.int(120, 240)) % 360;
  const stage = rgbToHex(hsvToRgb([stageHue, 0.25 + rng.next() * 0.2, 0.3 + rng.next() * 0.1]));
  const shadow = rgbToHex(hsvToRgb([stageHue, 0.35 + rng.next() * 0.2, 0.18 + rng.next() * 0.06]));
  const dir = rng.pick(
    err === 'mixedHighlight' ? MIXED_DIRS[form]
      : err === 'noCoreShadow' ? NO_CORE_DIRS[form]
        : DIRS_FOR[err] ?? [0, 1, 2, 3, 4, 5, 6, 7]);
  const mirrored = rng.chance(0.5);

  const look: LightDirectionPayload = {
    form, ramp, stage, shadow, dir, mirrored, directions: 8, error: RENDER_ERROR[err],
  };
  const options = rng.shuffle(errors).map((id) => ({ id, label: LABELS[id] }));
  const lampName = LIGHT_NAMES[mirrored ? (8 - dir) % 8 : dir]!;

  const WHY: Record<SpotErrorId, string> = {
    none:
      `Nothing is wrong. One lamp at the ${lampName}: the highlight faces it, the core shadow sits opposite, ` +
      'and the cast shadow falls away from the lamp.',
    pillow:
      'Pillow shading: the lightest pixels sit in the middle and the edges are darkest, whatever the lamp does. ' +
      'The form looks puffy and the light source disappears.',
    castWrong:
      `The lamp is at the ${lampName}, so the cast shadow must fall away from it. Here it falls toward the lamp, ` +
      'which breaks the single-light rule.',
    mixedHighlight:
      'A second highlight sits on the side that should be turning into shadow. One lamp gives one highlight; ' +
      'a stray bright patch from another direction makes the light inconsistent.',
    banding:
      'Banding: each ramp colour is a stripe of equal width running parallel to the outline. The bands follow the ' +
      'shape\'s edge instead of the form turning away from the light.',
    reflectedTooBright:
      'The reflected light on the shadow side is as bright as the lit side, so the terminator is lost and the form ' +
      'looks flat. Reflected light must stay darker than the midtone.',
    noCoreShadow:
      'There is no core shadow: the darkest tone along the terminator is missing, so the form never really turns ' +
      'away from the light and looks washed out.',
  };
  const perOption: Record<string, string> = {};
  for (const o of options) if (o.id !== err) perOption[o.id] = o.id === 'none'
    ? `There is a mistake here: ${LABELS[err].toLowerCase()}.`
    : `Not this one. Look for the real problem: ${LABELS[err].toLowerCase()}.`;

  return {
    id: `${ctx.source}:shading-spot-error:${seed}`,
    skill: ['shading.light-direction', 'shading.pillow', 'shading.banding', 'shading.core-shadow', 'shading.reflected', 'shading.cast-shadow'],
    type: 'spot-error',
    difficulty,
    prompt: 'What, if anything, is wrong with the shading?',
    payload: { image: lightImage(look), options } satisfies SpotErrorPayload,
    answer: err,
    hint: 'Check in turn: where is the highlight, which way does the cast shadow fall, and do the bands follow the light or just copy the outline?',
    explain: { correct: WHY[err], perOption, lessonRef: 'm05-shading/lessons/03-common-errors.md' },
    provenance: { generatorId: 'shading-spot-error', seed, params: { difficulty, errors, shapes, lowContrast } },
  };
};
