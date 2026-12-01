import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload, Pixel } from '../questions/click-pixel';
import { PixelBuffer } from '../render/buffer';
import { hsvToRgb, rgbToHex } from '../render/colour';
import type { FormId } from '../render/forms';
import type { ImageRef } from '../render/image-ref';
import { buildRamp } from '../render/ramp';
import { LIGHT_NAMES, SIZE, type Tone } from '../render/shading';
import { shadePayload, type LightDirectionPayload } from './light-direction';

/**
 * Generator `multi-object-consistency`: three forms stand side by side under one lamp, except one that is lit
 * from somewhere else. Click the odd one out. Question type: `click-pixel` (region = every non-floor pixel of
 * the odd object). Skill: noticing a second, impossible light.
 */

export interface LightSceneParams { objects: LightDirectionPayload[] }
export const LIGHT_SCENE = 'light-scene';
export const sceneImage = (params: LightSceneParams): ImageRef => ({ renderer: LIGHT_SCENE, params });

/** Shade each object into its own 32 px cell, left to right. */
function shadeScene(p: LightSceneParams): { image: PixelBuffer; tones: Tone[][] } {
  const image = new PixelBuffer(SIZE * p.objects.length, SIZE);
  const tones: Tone[][] = [];
  p.objects.forEach((o, i) => {
    const r = shadePayload(o);
    tones.push(r.tones);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const c = r.image.get(x, y); image.set(i * SIZE + x, y, c.rgb, c.a); }
  });
  return { image, tones };
}
export const renderScene = (p: LightSceneParams): PixelBuffer => shadeScene(p).image;

const SHAPES: Record<number, FormId[]> = {
  1: ['sphere'], 2: ['sphere', 'cube'], 3: ['sphere', 'cube', 'cylinder'],
  4: ['sphere', 'cube', 'cylinder', 'cone'], 5: ['sphere', 'cube', 'cylinder', 'cone', 'torus'],
};
/** Smallest allowed angle (in 45° steps) between the shared lamp and the odd one's lamp. */
const MIN_GAP: Record<number, number> = { 1: 4, 2: 3, 3: 3, 4: 2, 5: 2 };

const gapOf = (a: number, b: number): number => Math.min((a - b + 8) % 8, (b - a + 8) % 8);
const countDiff = (a: PixelBuffer, b: PixelBuffer): number => {
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2]) n++;
  return n;
};

export const multiObjectConsistency: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const shapes = (params.shapes as FormId[] | undefined) ?? SHAPES[difficulty]!;
  const lowContrast = (params.lowContrast as boolean | undefined) ?? difficulty >= 5;

  const hue0 = rng.int(0, 359);
  const stageHue = (hue0 + rng.int(120, 240)) % 360;
  const stage = rgbToHex(hsvToRgb([stageHue, 0.25 + rng.next() * 0.2, 0.3 + rng.next() * 0.1]));
  const shadow = rgbToHex(hsvToRgb([stageHue, 0.35 + rng.next() * 0.2, 0.18 + rng.next() * 0.06]));
  const sat = 0.45 + rng.next() * 0.4;
  const hueShift = rng.int(0, 30) * (rng.chance(0.5) ? 1 : -1);
  const valueRange: [number, number] = lowContrast ? [0.3 + rng.next() * 0.1, 0.8] : [0.14, 1];

  const lamp = rng.int(0, 7);
  const oddIndex = rng.int(0, 2);
  const makeObject = (form: FormId, dir: number, hue: number): LightDirectionPayload => ({
    form, dir, mirrored: false, directions: 8, stage, shadow,
    ramp: buildRamp({ base: hsvToRgb([hue, sat, 0.7]), steps: 6, hueShift, valueRange }).map(rgbToHex),
  });

  let objects: LightDirectionPayload[] = [];
  let oddDir = lamp;
  for (let attempt = 0; attempt < 40; attempt++) {
    // Sizeable gap first; relax it on later attempts so a hard seed can never fail to produce a scene.
    const minGap = attempt < 30 ? MIN_GAP[difficulty]! : 2;
    const candidate = rng.int(0, 7);
    if (gapOf(candidate, lamp) < minGap) continue;
    const forms = [0, 1, 2].map(() => rng.pick(shapes));
    const hues = [0, 1, 2].map(() => (hue0 + rng.int(0, 60)) % 360);
    const objs = forms.map((f, i) => makeObject(f, i === oddIndex ? candidate : lamp, hues[i]!));
    // The odd object must look different from how it would under the shared lamp, or the question is unfair.
    const same = shadePayload({ ...objs[oddIndex]!, dir: lamp }).image;
    if (countDiff(same, shadePayload(objs[oddIndex]!).image) < 24) continue;
    objects = objs; oddDir = candidate;
    break;
  }
  if (!objects.length) throw new Error(`multi-object-consistency: no scene for seed ${seed}`);

  const scene = shadeScene({ objects });
  const region: Pixel[] = [];
  const keys = ['o0', 'o1', 'o2', 'floor'];
  const cells: number[] = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE * 3; x++) {
      const obj = Math.floor(x / SIZE);
      const tone = scene.tones[obj]![y * SIZE + (x % SIZE)]!;
      const isFloor = tone === 'stage';
      cells.push(isFloor ? 3 : obj);
      if (obj === oddIndex && !isFloor) region.push({ x, y });
    }
  }
  const answer: ClickPixelAnswer = { regions: [region], tolerance: difficulty <= 2 ? 1 : 0 };
  const payload: ClickPixelPayload = { image: sceneImage({ objects }), labels: { w: SIZE * 3, keys, cells } };

  const side = ['left', 'middle', 'right'];
  const perOption: Record<string, string> = {
    floor: 'You clicked the floor. Click the form that is lit from a different side than the others.',
  };
  for (let i = 0; i < 3; i++) {
    if (i === oddIndex) continue;
    perOption[`o${i}`] = `The ${side[i]} form is lit from the ${LIGHT_NAMES[lamp]}, like its neighbour. Its highlight and its cast shadow agree with the shared lamp.`;
  }

  return {
    id: `${ctx.source}:multi-object-consistency:${seed}`,
    skill: ['shading.multiple-lights', 'shading.light-direction'],
    type: 'click-pixel',
    difficulty,
    prompt: 'These three forms share one scene and one lamp, except one. **Click the form that is lit inconsistently.**',
    payload,
    answer,
    hint: 'Find the highlight and the cast shadow on each form. Two forms agree on where the lamp is; the third disagrees.',
    explain: {
      correct: `The ${side[oddIndex]} form is lit from the ${LIGHT_NAMES[oddDir]}, while the other two are lit from the ${LIGHT_NAMES[lamp]}. In one scene every form has to answer to the same lamp: highlight toward it, core shadow and cast shadow away from it. A form that breaks this reads as a pasted-in sticker.`,
      perOption,
      lessonRef: 'm05-shading/lessons/03-common-errors.md#mixed',
    },
    provenance: { generatorId: 'multi-object-consistency', seed, params: { difficulty, shapes, lowContrast } },
  };
};
