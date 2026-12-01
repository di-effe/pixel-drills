import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import { hsvToRgb, rgbToHex } from '../render/colour';
import type { FormId } from '../render/forms';
import { buildRamp } from '../render/ramp';
import { LIGHT_NAMES, mirrorDir } from '../render/shading';
import type { ImageRef } from '../render/image-ref';
import { lightImage, type LightDirectionPayload } from './light-direction';

/**
 * Generator `light-pick-correct`: "the lamp is at the top-left; which image is lit
 * correctly?" Four images of the same form: correct, mirrored light, pillow shading,
 * and a light from a different side. Question type: `pick-correct`.
 */

export interface LightPickPayload {
  lamp: number;                      // lamp index the prompt names
  options: { id: string; image: ImageRef }[];
}

const SHAPES: Record<number, FormId[]> = {
  1: ['sphere'],
  2: ['sphere', 'cube'],
  3: ['sphere', 'cube', 'cylinder'],
  4: ['sphere', 'cube', 'cylinder', 'cone'],
  5: ['sphere', 'cube', 'cylinder', 'cone', 'torus'],
};

export const lightPickCorrect: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const shapes = (params.shapes as FormId[] | undefined) ?? SHAPES[difficulty]!;
  const lowContrast = (params.lowContrast as boolean | undefined) ?? difficulty >= 5;

  const form = rng.pick(shapes);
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

  const lamp = rng.int(0, 7);
  // Mirror of top/bottom lights is the same image, so use the opposite side instead.
  const wrongSide = mirrorDir(lamp) === lamp ? (lamp + 4) % 8 : mirrorDir(lamp);
  const others = [0, 1, 2, 3, 4, 5, 6, 7].filter((d) => d !== lamp && d !== wrongSide);
  const randomDir = rng.pick(others);

  const img = (dir: number, error?: 'pillow'): LightDirectionPayload =>
    ({ form, ramp, stage, shadow, dir, mirrored: false, directions: 8, error });
  const ref = (p: LightDirectionPayload): ImageRef => lightImage(p);
  const kinds = [
    { kind: 'correct', image: img(lamp) },
    { kind: 'mirrored', image: img(wrongSide) },
    { kind: 'pillow', image: img(lamp, 'pillow') },
    { kind: 'other', image: img(randomDir) },
  ];
  const order = rng.shuffle(kinds);
  const options = order.map((o, i) => ({ id: String(i), image: ref(o.image) }));
  const answer = String(order.findIndex((o) => o.kind === 'correct'));

  const name = LIGHT_NAMES[lamp]!;
  const perOption: Record<string, string> = {};
  order.forEach((o, i) => {
    if (o.kind === 'mirrored') perOption[String(i)] = wrongSide === (lamp + 4) % 8 && mirrorDir(lamp) === lamp
      ? `This is lit from the ${LIGHT_NAMES[wrongSide]}, the opposite side: highlight and cast shadow are swapped.`
      : `This is lit from the ${LIGHT_NAMES[wrongSide]}, the mirror image of the ${name}. Check which side the highlight is on.`;
    if (o.kind === 'pillow') perOption[String(i)] =
      'Pillow shading: the lightest pixels sit in the middle and the edges are darkest, whatever the lamp does. The form looks puffy and ignores the light.';
    if (o.kind === 'other') perOption[String(i)] =
      `The highlight and cast shadow point to the ${LIGHT_NAMES[randomDir]}, not the ${name}.`;
  });

  return {
    id: `${ctx.source}:light-pick-correct:${seed}`,
    skill: ['shading.light-direction', 'shading.pillow'],
    type: 'pick-correct',
    difficulty,
    prompt: `The light is at the **${name}**. Which image is lit correctly?`,
    payload: { lamp, options } satisfies LightPickPayload,
    hint: 'Find the highlight first: it must face the lamp, and the cast shadow must fall away from it. Rule out any image whose lightest spot sits in the middle.',
    answer,
    explain: {
      correct:
        `With the lamp at the ${name}, the highlight sits on that side, the core shadow on the opposite side, ` +
        `and the cast shadow falls away from the lamp. Shading follows the light, not the centre of the shape.`,
      perOption,
      lessonRef: 'm05-shading/lessons/01-one-light.md#reading',
    },
    provenance: { generatorId: 'light-pick-correct', seed, params: { difficulty, shapes, lowContrast } },
  };
};
