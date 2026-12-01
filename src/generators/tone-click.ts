import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload, Pixel } from '../questions/click-pixel';
import { hsvToRgb, rgbToHex } from '../render/colour';
import type { FormId } from '../render/forms';
import { buildRamp } from '../render/ramp';
import { SIZE, type Tone } from '../render/shading';
import { lightImage, shadePayload, type LightDirectionPayload } from './light-direction';

/**
 * Generator `tone-click`: "Click the core shadow." The renderer labels every pixel with its tone, so the
 * correct area is exact. Question type: `click-pixel`.
 */

type Target = 'highlight' | 'cast' | 'core' | 'reflected' | 'halftone';

const TARGETS_BY_DIFFICULTY: Record<number, Target[]> = {
  1: ['highlight', 'cast'],
  2: ['highlight', 'cast', 'core'],
  3: ['highlight', 'cast', 'core', 'reflected'],
  4: ['highlight', 'cast', 'core', 'reflected', 'halftone'],
  5: ['highlight', 'cast', 'core', 'reflected', 'halftone'],
};
const SHAPES: Record<number, FormId[]> = {
  1: ['sphere'], 2: ['sphere', 'cylinder'], 3: ['sphere', 'cylinder', 'cone'],
  4: ['sphere', 'cylinder', 'cone', 'torus'], 5: ['sphere', 'cylinder', 'cone', 'torus'],
};

const NAME: Record<Target, string> = {
  highlight: 'highlight', cast: 'cast shadow', core: 'core shadow', reflected: 'reflected light', halftone: 'halftone',
};
/** Every tone the renderer can label, with the one-line definition used in hints and "you clicked X" feedback. */
const INFO: Record<Tone, { name: string; def: string }> = {
  highlight: { name: 'highlight', def: 'the brightest small area, where the surface faces the lamp head-on' },
  light: { name: 'light tone', def: 'the broad lit area around the highlight, facing the lamp but not head-on' },
  halftone: { name: 'halftone', def: 'the transition band between the lit area and the core shadow, around the terminator' },
  core: { name: 'core shadow', def: "the darkest tone on the form itself, just past the terminator, on the side turned away from the lamp" },
  reflected: { name: 'reflected light', def: 'the thin lighter band at the shadow-side edge, from light bouncing off the surroundings' },
  cast: { name: 'cast shadow', def: 'the dark shape the form throws on the floor, away from the lamp' },
  outline: { name: 'outline', def: 'the dark line around the form, a drawing choice rather than a lighting effect' },
  stage: { name: 'background', def: 'the floor or backdrop behind the form' },
};
const TONE_KEYS = Object.keys(INFO) as Tone[];
const MIN_PIXELS: Record<Target, number> = { highlight: 2, cast: 6, core: 4, reflected: 4, halftone: 4 };

export const toneClick: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const targets = (params.targets as Target[] | undefined) ?? TARGETS_BY_DIFFICULTY[difficulty]!;
  const shapes = (params.shapes as FormId[] | undefined) ?? SHAPES[difficulty]!;
  const lowContrast = (params.lowContrast as boolean | undefined) ?? difficulty >= 5;

  const target = rng.pick(targets);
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

  // Redraw the lamp/form until the asked-for tone has enough pixels to be a fair target.
  let look: LightDirectionPayload | undefined;
  let tones: Tone[] = [];
  for (let attempt = 0; attempt < 30 && !look; attempt++) {
    const cand: LightDirectionPayload = {
      form: attempt < 25 ? rng.pick(shapes) : 'sphere', ramp, stage, shadow,
      dir: rng.int(0, 7), mirrored: false, directions: 8,
    };
    const t = shadePayload(cand).tones;
    if (t.filter((x) => x === target).length >= MIN_PIXELS[target]) { look = cand; tones = t; }
  }
  if (!look) throw new Error(`tone-click: no usable ${target} found for seed ${seed}`);

  const region: Pixel[] = [];
  tones.forEach((t, i) => { if (t === target) region.push({ x: i % SIZE, y: Math.floor(i / SIZE) }); });
  const answer: ClickPixelAnswer = { regions: [region], tolerance: difficulty <= 2 ? 1 : 0 };
  const payload: ClickPixelPayload = {
    image: lightImage(look),
    labels: { w: SIZE, keys: TONE_KEYS, cells: tones.map((t) => TONE_KEYS.indexOf(t)) },
  };

  const perOption: Record<string, string> = {};
  for (const t of TONE_KEYS) {
    if (t === target) continue;
    perOption[t] = `You clicked the ${INFO[t].name}: ${INFO[t].def}.`;
  }

  return {
    id: `${ctx.source}:tone-click:${seed}`,
    skill: [`shading.${target === 'cast' ? 'cast-shadow' : target === 'core' ? 'core-shadow' : target === 'reflected' ? 'reflected' : 'forms'}`],
    type: 'click-pixel',
    difficulty,
    prompt: `Click the **${NAME[target]}**.`,
    payload,
    answer,
    hint: `The ${NAME[target]} is ${INFO[target as Tone].def}.`,
    explain: {
      correct: `That is the ${NAME[target]}: ${INFO[target as Tone].def}. Every tone on a form follows from where the lamp is.`,
      perOption,
      lessonRef: 'm05-shading/lessons/02-forms.md',
    },
    provenance: { generatorId: 'tone-click', seed, params: { difficulty, targets, shapes, lowContrast } },
  };
};
