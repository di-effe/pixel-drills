import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import { hsvToRgb, oklabL, hexToRgb, rgbToHex } from '../render/colour';
import { FIGURE_H, FIGURE_W, SCENE_LAYERS, colourWithL, mixHex, type HillLayer, type SceneParams } from '../render/scene';

/**
 * Depth drills (module M12):
 *  - `depth-order` (`order`): hills drawn one at a time on the same sky; sort them far to near.
 *    Far layers sit closer to the sky colour (atmospheric perspective), whether the sky is light or dark.
 *  - `depth-pick-correct` (`pick-correct`): three scenes with the same hills; only one has depth that reads right.
 *  - `contrast-separation-ab` (`pick-correct`): which background keeps the figure readable?
 */
const LESSON = 'm12-backgrounds/lessons/01-depth.md#atmospheric';
const lOf = (hex: string): number => oklabL(hexToRgb(hex));
const pct = (v: number): string => `${Math.round(v * 100)}%`;
const ref = (p: SceneParams) => ({ renderer: SCENE_LAYERS, params: p });

interface Palette { sky: string; near: string; night: boolean }
function palette(rng: Rng, difficulty: number): Palette {
  const night = difficulty >= 3 && rng.chance(0.35);
  const hue = rng.int(0, 359);
  return night
    ? { sky: rgbToHex(hsvToRgb([(hue + 200) % 360, 0.5, 0.34])), near: rgbToHex(hsvToRgb([hue, 0.4, 0.06])), night }
    : { sky: rgbToHex(hsvToRgb([(hue + 180) % 360, 0.3, 0.92])), near: rgbToHex(hsvToRgb([hue, 0.55, 0.28])), night };
}
const hill = (rng: Rng, hex: string, base: number, amp: number): HillLayer => ({ hex, base, amp, freq: rng.int(1, 3), phase: Math.round(rng.next() * 628) / 100 });

/** Strength of each layer, far to near (0 = sky colour, 1 = full near colour). The gap shrinks with difficulty. */
function strengths(rng: Rng, n: number, difficulty: number): number[] {
  const lo = 0.2 + 0.04 * (difficulty - 1), hi = 1;
  return Array.from({ length: n }, (_, j) => Math.round((lo + ((hi - lo) * j) / (n - 1) + (j > 0 && j < n - 1 ? (rng.next() - 0.5) * 0.04 : 0)) * 1000) / 1000);
}

export const depthOrder: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const n = difficulty <= 2 ? 3 : difficulty <= 4 ? 4 : 5;
  const pal = palette(rng, difficulty), ks = strengths(rng, n, difficulty);
  const items = rng.shuffle(ks.map((k, j) => ({ id: `l${j}`, k, hex: mixHex(pal.sky, pal.near, k) })));
  const farToNear = [...items].sort((a, b) => a.k - b.k);
  const perOption: Record<string, string> = {};
  items.forEach((it) => { perOption[it.id] = `This hill differs from the sky by ${pct(Math.abs(lOf(it.hex) - lOf(pal.sky)))} in value, so it is number ${farToNear.indexOf(it) + 1} from the far side. The more a layer looks like the sky, the farther away it reads.`; });
  return {
    id: `${ctx.source}:depth-order:${seed}`,
    skill: ['bg.depth', 'bg.atmospheric'],
    type: 'order',
    difficulty,
    prompt: `Each picture shows one hill layer on the same ${pal.night ? 'night' : 'day'} sky. Sort them from **farthest to nearest**.`,
    payload: {
      items: items.map((it) => ({ id: it.id, image: ref({ w: 40, h: 28, sky: pal.sky, layers: [hill(rng, it.hex, 14, 5)] }) })),
      first: 'farthest', last: 'nearest',
    },
    answer: farToNear.map((it) => it.id),
    hint: 'Compare each hill with the sky. Which one almost melts into it, and which one stands out most?',
    explain: {
      correct: 'Air between you and a far hill softens it: its contrast with the sky drops and its colour moves toward the sky colour. So the layer closest to the sky colour is the farthest, and the one with the strongest contrast is the nearest. This works for a night sky too: far hills are close to the sky colour there as well.',
      perOption,
      lessonRef: LESSON,
    },
    provenance: { generatorId: 'depth-order', seed, params: { difficulty, night: pal.night } },
  };
};

export const depthPickCorrect: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const pal = palette(rng, difficulty), ks = strengths(rng, 3, difficulty);
  const shapes = [hill(rng, '', 12, 4), hill(rng, '', 17, 4), hill(rng, '', 23, 3)];
  const scene = (k: number[]): SceneParams => ({ w: 48, h: 32, sky: pal.sky, layers: shapes.map((s, j) => ({ ...s, hex: mixHex(pal.sky, pal.near, k[j]!) })) });
  const flat = 0.6 + rng.next() * 0.25;
  const opts = rng.shuffle([
    { id: 'correct', p: scene(ks) },
    { id: 'reversed', p: scene([...ks].reverse()) },
    { id: 'flat', p: scene([flat, flat, flat]) },
  ]);
  return {
    id: `${ctx.source}:depth-pick-correct:${seed}`,
    skill: ['bg.depth', 'bg.atmospheric'],
    type: 'pick-correct',
    difficulty,
    prompt: 'All three scenes have the same hills. In which one do the layers **read as far to near**?',
    payload: { options: opts.map((o) => ({ id: o.id, image: ref(o.p) })) },
    answer: 'correct',
    hint: 'Far things should be closer to the sky colour and have less contrast. Which scene does that from the back to the front?',
    explain: {
      correct: 'Contrast with the sky grows from the back layer to the front layer. That is atmospheric perspective, and it gives depth without any other trick.',
      perOption: {
        reversed: 'Here the farthest hill has the strongest contrast and the nearest almost melts into the sky. The depth is upside down, so the eye reads the back layer as the front.',
        flat: 'All layers have the same colour, so they merge into one shape. With no change in contrast there is no depth cue.',
      },
      lessonRef: LESSON,
    },
    provenance: { generatorId: 'depth-pick-correct', seed, params: { difficulty, night: pal.night } },
  };
};

/** Gap in OKLab lightness between the figure and the layer behind it, for the version that fails (smaller = more obvious). */
const BAD_GAP: Record<number, number> = { 1: 0.02, 2: 0.04, 3: 0.06, 4: 0.08, 5: 0.1 };
const GOOD_GAP = 0.32;

export const contrastSeparationAb: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const figHue = rng.int(0, 359);
  let figL = 0.5, figure = '', good = '', bad = '', skyHex = '';
  for (let a = 0; a < 200 && !good; a++) {
    figL = 0.4 + rng.next() * 0.3;
    const f = colourWithL(figHue, 0.6, figL);
    if (!f) continue;
    const side = rng.chance(0.5) ? 1 : -1;
    const hue = rng.int(0, 359);
    const mk = (gap: number) => colourWithL(hue, 0.35, lOf(f) + side * gap) ?? colourWithL(hue, 0.35, lOf(f) - side * gap);
    const g = mk(GOOD_GAP), b = colourWithL(hue, 0.35, lOf(f) + side * BAD_GAP[difficulty]!) ?? colourWithL(hue, 0.35, lOf(f) - side * BAD_GAP[difficulty]!);
    if (g && b && Math.abs(lOf(g) - lOf(f)) >= GOOD_GAP - 0.04 && Math.abs(lOf(b) - lOf(f)) <= BAD_GAP[difficulty]! + 0.02) { figure = f; good = g; bad = b; }
  }
  if (!good) throw new Error(`contrast-separation-ab: no colours for seed ${seed}`);
  skyHex = rgbToHex(hsvToRgb([rng.int(0, 359), 0.2, 0.9]));
  const far = hill(rng, '', 8, 2), near = hill(rng, '', 14, 2);
  const x = rng.int(8, 34);
  const scene = (bg: string): SceneParams => ({
    w: 48, h: 32, sky: skyHex,
    layers: [{ ...far, hex: mixHex(skyHex, bg, 0.5) }, { ...near, hex: bg }],
    figure: { hex: figure, x, y: 32 - FIGURE_H - 3 },
  });
  const opts = rng.shuffle([{ id: 'good', p: scene(good) }, { id: 'bad', p: scene(bad) }]);
  return {
    id: `${ctx.source}:contrast-separation-ab:${seed}`,
    skill: ['bg.foreground-separation'],
    type: 'pick-correct',
    difficulty,
    prompt: 'The figure walks in front of the nearest hill. Which background keeps the figure **easier to read**?',
    payload: { options: opts.map((o) => ({ id: o.id, image: ref(o.p) })) },
    answer: 'good',
    hint: 'Squint, or imagine the picture in grey. Which background is farther from the figure in value?',
    explain: {
      correct: `The figure is ${pct(figL)} in value and the hill behind it differs by about ${pct(Math.abs(lOf(good) - lOf(figure)))}. A clear value gap separates the gameplay layer from the background, whatever the hues are.`,
      perOption: { bad: `The hill behind the figure is only about ${pct(Math.abs(lOf(bad) - lOf(figure)))} different in value, so the figure blends into it. A different hue is not enough: keep backgrounds calmer and away from the values the player and enemies use.` },
      lessonRef: 'm12-backgrounds/lessons/02-separation.md#separation',
    },
    provenance: { generatorId: 'contrast-separation-ab', seed, params: { difficulty } },
  };
};
