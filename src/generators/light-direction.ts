import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { PixelBuffer } from '../render/buffer';
import type { ImageRef } from '../render/image-ref';
import { hsvToRgb, rgbToHex } from '../render/colour';
import { FORMS, type FormId } from '../render/forms';
import { buildRamp, rampFromHex } from '../render/ramp';
import { LIGHT_NAMES, mirrorDir, shade, type ShadedResult, type ShadingError } from '../render/shading';

/**
 * Generator `light-direction`: a shaded form, the learner says where the lamp is.
 * Question type: `dir-ring` (8 positions; the 16-direction variant
 * from CLAUDE.md §6 need renderer support first, see docs/STATUS.md).
 */

/** Everything needed to redraw the image. Serialisable; the UI and preview tool call `renderPayload`. */
export interface LightDirectionPayload {
  form: FormId;
  ramp: string[];   // 6 hex colours, darkest first
  stage: string;
  shadow: string;
  dir: number;      // light index as rendered, before mirroring
  mirrored: boolean; // image is flipped left-right after rendering
  directions: 8;
  error?: ShadingError; // optional shading mistake (used by light-pick-correct)
  elevation?: number;   // lamp height in degrees above the floor; default lamp when absent (used by light-elevation)
}

/** `renderers` registry id for shaded forms; params are a `LightDirectionPayload`. */
export const LIGHT_SHADED = 'light-shaded';
export const lightImage = (params: LightDirectionPayload): ImageRef => ({ renderer: LIGHT_SHADED, params });

/** Payload of a `dir-ring` question. */
export interface DirRingPayload {
  image: ImageRef;
  directions: 8;
}

const DEFAULT_SHAPES: Record<number, FormId[]> = {
  1: ['sphere'],
  2: ['sphere', 'cube'],
  3: ['sphere', 'cube', 'cylinder'],
  4: ['sphere', 'cube', 'cylinder', 'cone'],
  5: ['sphere', 'cube', 'cylinder', 'cone', 'torus'],
};

const hexToTuple = (h: string): [number, number, number] =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

/** Render with per-pixel tone labels. Ignores `mirrored` (the tone map would need flipping too). */
export function shadePayload(p: LightDirectionPayload): ShadedResult {
  return shade({
    form: FORMS[p.form](),
    ramp: rampFromHex(p.ramp),
    dir: p.dir,
    error: p.error,
    elevation: p.elevation,
    stage: hexToTuple(p.stage),
    shadow: hexToTuple(p.shadow),
  });
}

export function renderPayload(p: LightDirectionPayload): PixelBuffer {
  const img = shadePayload(p).image;
  if (!p.mirrored) return img;
  const out = img.scaled(1);
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const { rgb, a } = img.get(img.width - 1 - x, y);
      out.set(x, y, rgb, a);
    }
  }
  return out;
}

export const lightDirection: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const shapes = (params.shapes as FormId[] | undefined) ?? DEFAULT_SHAPES[difficulty]!;
  const lowContrast = (params.lowContrast as boolean | undefined) ?? difficulty >= 5;

  const form = rng.pick(shapes);
  const hue = rng.int(0, 359);
  const hueShift = rng.int(0, 30) * (rng.chance(0.5) ? 1 : -1);
  const sat = 0.45 + rng.next() * 0.4;
  const base = hsvToRgb([hue, sat, 0.7]);
  const ramp = buildRamp({
    base, steps: 6, hueShift,
    valueRange: lowContrast ? [0.3 + rng.next() * 0.1, 0.8] : [0.14, 1],
  });
  const stageHue = (hue + rng.int(120, 240)) % 360;
  const stage = hsvToRgb([stageHue, 0.25 + rng.next() * 0.2, 0.3 + rng.next() * 0.1]);
  const shadow = hsvToRgb([stageHue, 0.35 + rng.next() * 0.2, 0.18 + rng.next() * 0.06]);
  const dir = rng.int(0, 7);
  const mirrored = rng.chance(0.5);

  const payload: LightDirectionPayload = {
    form, ramp: ramp.map(rgbToHex), stage: rgbToHex(stage), shadow: rgbToHex(shadow),
    dir, mirrored, directions: 8,
  };
  const answer = mirrored ? mirrorDir(dir) : dir;
  const name = LIGHT_NAMES[answer]!;

  const perOption: Record<string, string> = {};
  for (let d = 0; d < 8; d++) {
    if (d === answer) continue;
    const gap = Math.min((d - answer + 8) % 8, (answer - d + 8) % 8);
    perOption[String(d)] = gap === 4
      ? `${LIGHT_NAMES[d]} is the opposite side: the lit side faces ${name}, and the cast shadow falls away from the lamp.`
      : gap === 1
        ? `${LIGHT_NAMES[d]} is the next position over. Compare where the highlight sits relative to the form's centre, and which way the cast shadow points.`
        : `The highlight and the cast shadow both point to ${name}, not ${LIGHT_NAMES[d]}.`;
  }

  return {
    id: `${ctx.source}:light-direction:${seed}`,
    skill: ['shading.light-direction'],
    type: 'dir-ring',
    difficulty,
    prompt: 'Where is the light coming from?',
    payload: { image: lightImage(payload), directions: 8 } satisfies DirRingPayload,
    hint: 'Find the highlight: the lightest pixels. The lamp is on that side of the form. The cast shadow on the floor falls the other way.',
    answer,
    explain: {
      correct:
        `The light is at the ${name}. The highlight sits on the side facing the lamp, ` +
        `the core shadow sits on the opposite side, and the cast shadow falls away from the light. ` +
        `One light source means every form in the scene agrees on this.`,
      perOption,
      lessonRef: 'm05-shading/lessons/01-one-light.md#reading',
    },
    provenance: { generatorId: 'light-direction', seed, params: { difficulty, shapes, lowContrast } },
  };
};
