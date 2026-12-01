import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { SpotErrorPayload } from './shading-spot-error';
import { hsvToRgb, rgbToHex } from '../render/colour';
import type { FormId } from '../render/forms';
import { buildRamp } from '../render/ramp';
import { LIGHT_NAMES } from '../render/shading';
import { lightImage, type LightDirectionPayload } from './light-direction';

/**
 * Generator `light-elevation`: how high is the lamp? A low lamp lights the form from the side and throws a long
 * cast shadow; a high lamp lights the top, leaves the sides darker, and throws a short shadow.
 * Question type: `spot-error` (one image, pick a label). Distinct from `light-direction`, which asks where around the form.
 */
type Level = 'low' | 'mid' | 'high';
const LABEL: Record<Level, string> = {
  low: 'Low lamp, close to the horizon',
  mid: 'Medium lamp, about halfway up',
  high: 'High lamp, nearly overhead',
};
/** Centre elevation in degrees, and how far a seed may jitter it (kept well inside each level). */
const DEG: Record<Level, number> = { low: 18, mid: 45, high: 74 };
const LEVELS: Record<number, Level[]> = { 1: ['low', 'high'], 2: ['low', 'high'], 3: ['low', 'mid', 'high'], 4: ['low', 'mid', 'high'], 5: ['low', 'mid', 'high'] };
const SHAPES: Record<number, FormId[]> = {
  1: ['sphere'], 2: ['sphere', 'cylinder'], 3: ['sphere', 'cube', 'cylinder'],
  4: ['sphere', 'cube', 'cylinder', 'cone'], 5: ['sphere', 'cube', 'cylinder', 'cone', 'torus'],
};

export const lightElevation: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const levels = (params.levels as Level[] | undefined) ?? LEVELS[difficulty]!;
  const shapes = (params.shapes as FormId[] | undefined) ?? SHAPES[difficulty]!;
  const jitter = difficulty >= 4 ? 8 : difficulty >= 3 ? 4 : 0;

  const level = rng.pick(levels);
  const elevation = DEG[level] + rng.int(-jitter, jitter);
  const hue = rng.int(0, 359);
  const ramp = buildRamp({
    base: hsvToRgb([hue, 0.45 + rng.next() * 0.4, 0.7]), steps: 6,
    hueShift: rng.int(0, 30) * (rng.chance(0.5) ? 1 : -1), valueRange: [0.14, 1],
  }).map(rgbToHex);
  const stageHue = (hue + rng.int(120, 240)) % 360;
  // Elevation is easiest to read from the cast shadow, which only exists for lamps on the upper half: use those.
  const dir = rng.pick([1, 7, 2, 6]);
  const look: LightDirectionPayload = {
    form: rng.pick(shapes), ramp, dir, mirrored: false, directions: 8, elevation,
    stage: rgbToHex(hsvToRgb([stageHue, 0.25 + rng.next() * 0.2, 0.3 + rng.next() * 0.1])),
    shadow: rgbToHex(hsvToRgb([stageHue, 0.35 + rng.next() * 0.2, 0.18 + rng.next() * 0.06])),
  };
  const options = rng.shuffle(levels).map((id) => ({ id, label: LABEL[id] }));

  const WHY: Record<Level, string> = {
    low: 'A low lamp skims the form: the lit side is narrow, the terminator moves toward the lamp, and the cast shadow stretches far across the floor.',
    mid: 'A medium lamp lights the top and the lamp side about equally, and throws a cast shadow about as long as the form is tall.',
    high: 'A high lamp is almost overhead: the top is bright, the sides fall into shadow quickly, and the cast shadow is short and tucked under the form.',
  };
  const perOption: Record<string, string> = {};
  for (const o of options) if (o.id !== level) {
    perOption[o.id] = `Not ${LABEL[o.id].split(',')[0]!.toLowerCase()}. Check the cast shadow first: ${level === 'low' ? 'it is long' : level === 'high' ? 'it is short' : 'it is neither very long nor very short'}.`;
  }

  return {
    id: `${ctx.source}:light-elevation:${seed}`,
    skill: ['shading.light-direction', 'shading.cast-shadow'],
    type: 'spot-error',
    difficulty,
    prompt: `The lamp is at the ${LIGHT_NAMES[dir]}. **How high is it?**`,
    payload: { image: lightImage(look), options } satisfies SpotErrorPayload,
    answer: level,
    hint: 'Look at the cast shadow on the floor. Long means a low lamp, short means a high one. Then check how much of the form is lit.',
    explain: { correct: WHY[level], perOption, lessonRef: 'm05-shading/lessons/01-one-light.md#reading' },
    provenance: { generatorId: 'light-elevation', seed, params: { difficulty, levels, shapes } },
  };
};
