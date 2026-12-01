import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload, Pixel } from '../questions/click-pixel';
import { clusterRef, type Grid } from '../render/clusters';
import { hsvToRgb, rgbToHex } from '../render/colour';
import { figure, headPx } from '../render/characters';

/**
 * Character drills (module M13), on figures built from rectangles:
 *  - `proportion-identify` (`spot-error`): how many heads tall is this character (chibi / cartoon / heroic / realistic)?
 *  - `silhouette-readability-ab` (`pick-correct`): two silhouettes of one character; which pose reads better?
 *  - `view-consistency-spot` (`click-pixel`): four figures, one is drawn from the side while the rest face front.
 */
const LESSON = 'm13-characters/lessons/01-proportions.md';
const hex = (h: number, s: number, v: number): string => rgbToHex(hsvToRgb([((h % 360) + 360) % 360, s, v]));

function palette(rng: Rng): string[] {
  const hue = rng.int(0, 359), skin = rng.int(15, 40), j = () => (rng.int(0, 20) - 10) / 100;
  return [hex(hue + 180, 0.15, 0.72 + j() / 2), hex(hue, 0.55 + j(), 0.55 + j()), hex(skin, 0.4 + j(), 0.9), hex(hue + 220, 0.5 + j(), 0.35 + j() / 2), hex(0, 0, 0.1)];
}

interface Style { id: string; label: string; heads: number[]; why: string; not: string }
const STYLES: Style[] = [
  { id: 'chibi', label: 'Chibi (2-3 heads)', heads: [2, 2.5, 3], why: 'The head is a third to a half of the height, with a short body and short legs.', not: 'The head is far too large for that: it is a third or more of the height.' },
  { id: 'cartoon', label: 'Cartoon (4-5 heads)', heads: [4, 4.5], why: 'The head is about a quarter of the height, a common choice for readable game characters.', not: 'The head is not that big or that small: count how many heads fit in the height.' },
  { id: 'heroic', label: 'Heroic (6 heads)', heads: [5.5, 6], why: 'About six heads tall: taller than a cartoon, with room for longer limbs.', not: 'The head is not that size: count how many heads fit in the height.' },
  { id: 'realistic', label: 'Realistic (7-8 heads)', heads: [7.5, 8], why: 'About seven to eight heads tall, like an adult. At 32 px the head is only 4 px, so there is little room for a face.', not: 'The head is much smaller than that: seven or eight fit in the height.' },
];

export const proportionIdentify: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const pool = difficulty >= 4 ? STYLES : STYLES.filter((s) => s.id !== 'heroic');
  const style = rng.pick(pool), heads = rng.pick(style.heads);
  const grid = figure({ w: 32, h: 32, heads, view: 'front' });
  const n = Math.round((32 / headPx(32, heads)) * 10) / 10;
  return {
    id: `${ctx.source}:proportion-identify:${seed}`,
    skill: ['chars.proportions'],
    type: 'spot-error',
    difficulty,
    prompt: 'Which **proportion style** is this character? Count how many heads fit in its height.',
    payload: { image: clusterRef(grid, palette(rng)), options: pool.map((s) => ({ id: s.id, label: s.label })) },
    answer: style.id,
    hint: 'Measure the head, then see how many copies of it stack up to the full height.',
    explain: {
      correct: `${style.label}: the character is about ${n} heads tall. ${style.why} The head-to-body ratio sets the style, and it also sets how much room the body has at a given canvas size.`,
      perOption: Object.fromEntries(pool.filter((s) => s.id !== style.id).map((s) => [s.id, `Not ${s.label.split(' (')[0]!.toLowerCase()}. ${s.not}`])),
      lessonRef: `${LESSON}#proportions`,
    },
    provenance: { generatorId: 'proportion-identify', seed, params: { difficulty, heads } },
  };
};

/** Pixels the arms stick out by in the weaker pose, per difficulty (the readable pose is always 4). */
const BAD_SPREAD: Record<number, number> = { 1: 0, 2: 0, 3: 1, 4: 2, 5: 2 };

export const silhouetteReadabilityAb: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const heads = rng.pick([3, 3.5, 4, 4.5]), stage = hex(rng.int(0, 359), 0.1 + rng.int(0, 10) / 100, 0.75 + rng.int(0, 10) / 100), ink = hex(rng.int(0, 359), 0.3 + rng.int(0, 10) / 100, 0.08 + rng.int(0, 8) / 100);
  const sil = (g: Grid) => clusterRef(g.map((r) => r.map((v) => (v ? 1 : 0))), [stage, ink]);
  const clear = figure({ w: 32, h: 32, heads, view: 'front', spread: 4, legGap: 2 });
  const muddy = figure({ w: 32, h: 32, heads, view: 'front', spread: BAD_SPREAD[difficulty]!, legGap: difficulty <= 3 ? 0 : 1 });
  const opts = rng.shuffle([{ id: 'clear', g: clear }, { id: 'muddy', g: muddy }]);
  return {
    id: `${ctx.source}:silhouette-readability-ab:${seed}`,
    skill: ['chars.silhouette'],
    type: 'pick-correct',
    difficulty,
    prompt: 'These are silhouettes of the same character in two poses. Which pose **reads better** as a shape?',
    payload: { options: opts.map((o) => ({ id: o.id, image: sil(o.g) })) },
    answer: 'clear',
    hint: 'Fill both with black in your mind. Which one still shows arms, legs and a head as separate parts?',
    explain: {
      correct: 'The arms are away from the torso and the legs are apart, so the outline shows a head, two arms and two legs. A readable silhouette lets the player recognise the pose and the character at a glance.',
      perOption: { muddy: 'The arms sit against the torso and the legs merge, so the outline is one block. The pose still exists, but nothing shows it. Pull limbs out from the body in key poses so each one can be seen against the background.' },
      lessonRef: `${LESSON}#silhouette`,
    },
    provenance: { generatorId: 'silhouette-readability-ab', seed, params: { difficulty, heads } },
  };
};

export const viewConsistencySpot: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const SIZE = 16, n = 4, heads = rng.pick([3, 3.5, 4]);
  const narrow = difficulty <= 2 ? 0.6 : difficulty === 3 ? 0.8 : 0.9;
  const majority = rng.chance(0.5) ? 'front' : 'side', oddView = majority === 'front' ? 'side' : 'front', odd = rng.int(0, n - 1);
  const figs = Array.from({ length: n }, (_, i) => figure({ w: SIZE, h: SIZE, heads, view: i === odd ? oddView : majority, narrow }));
  const big: Grid = Array.from({ length: SIZE }, (_, y) => figs.flatMap((f) => f[y]!));
  const region: Pixel[] = [], keys = ['f0', 'f1', 'f2', 'f3', 'floor'], cells: number[] = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE * n; x++) {
    const k = Math.floor(x / SIZE), solid = big[y]![x] !== 0;
    cells.push(solid ? k : 4);
    if (k === odd && solid) region.push({ x, y });
  }
  const pos = ['first', 'second', 'third', 'fourth'];
  const perOption: Record<string, string> = { floor: 'That is the empty stage. Click the figure drawn from a different view.' };
  for (let i = 0; i < n; i++) if (i !== odd) perOption[`f${i}`] = `The ${pos[i]} figure is drawn ${majority === 'front' ? 'from the front, with two eyes and a symmetrical body' : 'from the side, with one eye and the toe pointing forward'}, like most of the row.`;
  return {
    id: `${ctx.source}:view-consistency-spot:${seed}`,
    skill: ['chars.views'],
    type: 'click-pixel',
    difficulty,
    prompt: 'These four characters should be shown from the **same view**. One is drawn from a different view. Click it.',
    payload: { image: clusterRef(big, palette(rng)), labels: { w: SIZE * n, keys, cells } } satisfies ClickPixelPayload,
    answer: { regions: [region], tolerance: difficulty <= 2 ? 1 : 0 } satisfies ClickPixelAnswer,
    hint: 'Check the eyes first: two eyes mean a front view, one eye near the edge means a side view. Then check the body width and the feet.',
    explain: {
      correct: `The ${pos[odd]} figure is drawn from the ${oddView}; the rest are drawn from the ${majority}. In a ${majority} view the ${majority === 'front' ? 'body is symmetrical, with two eyes and two legs side by side' : 'body is narrower, with one eye and a toe pointing in the walking direction'}. All the frames of one game character must use one consistent view and one set of proportions.`,
      perOption,
      lessonRef: `${LESSON}#views`,
    },
    provenance: { generatorId: 'view-consistency-spot', seed, params: { difficulty, heads, majority } },
  };
};
