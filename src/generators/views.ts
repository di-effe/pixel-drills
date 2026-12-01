import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload, Pixel } from '../questions/click-pixel';
import { clusterRef, type Grid } from '../render/clusters';
import { hsvToRgb, rgbToHex } from '../render/colour';
import { VIEWS, VIEW_LABEL, crate, runLine, type View } from '../render/boxes';

/**
 * View drills (module M15), on one crate drawn in four views:
 *  - `view-identify` (`spot-error`): which view is this?
 *  - `iso-line-pick` (`pick-correct`): which line is a clean isometric (2:1) edge?
 *  - `view-mix-spot` (`click-pixel`): four crates, one is drawn in a different view from the rest.
 */
const LESSON = 'm15-views/lessons/01-views.md';
const hex = (h: number, s: number, v: number): string => rgbToHex(hsvToRgb([((h % 360) + 360) % 360, s, v]));
function boxColours(rng: Rng): string[] {
  const hue = rng.int(15, 50), j = () => rng.int(0, 10) / 100;
  return [hex(rng.int(0, 359), 0.12 + j() / 2, 0.7 + j() / 2), hex(hue, 0.45 + j(), 0.88 - j() / 2), hex(hue, 0.55 + j(), 0.68 - j() / 2), hex(hue, 0.6 + j(), 0.45 - j() / 2), hex(hue + 120, 0.3, 0.3 + j())];
}
const WHY: Record<View, { why: string; not: string }> = {
  'side': { why: 'Only the front face shows, as a flat square standing on a ground line, with no top. The camera looks straight at the side.', not: 'Look for the faces that show: a flat face on a ground line, with nothing on top, means a side view.' },
  'top-down': { why: 'Only the top face shows: the camera looks straight down, so you see a square and no sides.', not: 'Look for the faces that show: a lone square with no sides means a top-down view.' },
  'three-quarter': { why: 'The top and the front both show as rectangles, one above the other. It is the "slightly from above" view of many top-down adventure games.', not: 'Count the faces and look at their shape: two stacked rectangles, with no slanted edges, is a three-quarter view.' },
  'isometric': { why: 'Three faces show (top, left, right) with slanted edges: the top is a rhombus, and every edge runs 2 px across for 1 px down.', not: 'Look for slanted edges and three faces: a rhombus on top with two sides below is isometric.' },
};

export const viewIdentify: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const pool: View[] = difficulty <= 2 ? ['side', 'top-down', 'isometric'] : VIEWS;
  const v = rng.pick(pool), s = 2 * rng.int(5, 7);
  return {
    id: `${ctx.source}:view-identify:${seed}`,
    skill: ['view.side', 'view.top-down', 'view.three-quarter', 'view.isometric'],
    type: 'spot-error',
    difficulty,
    prompt: 'This crate is drawn from one of several **camera views**. Which one?',
    payload: { image: clusterRef(crate(v, 24, s), boxColours(rng)), options: pool.map((o) => ({ id: o, label: VIEW_LABEL[o] })) },
    answer: v,
    hint: 'Count the faces you can see, and look at whether the edges are straight or slanted.',
    explain: {
      correct: `${VIEW_LABEL[v]}. ${WHY[v].why}`,
      perOption: Object.fromEntries(pool.filter((o) => o !== v).map((o) => [o, `Not ${VIEW_LABEL[o].toLowerCase()}. ${WHY[v].why}`])),
      lessonRef: `${LESSON}#views`,
    },
    provenance: { generatorId: 'view-identify', seed, params: { difficulty, view: v, s } },
  };
};

const LINE_ROWS = 10;
const lineImg = (runs: number[], fg: string, bg: string) => clusterRef(runLine(36, 14, runs), [bg, fg]);

export const isoLinePick: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const bg = hex(rng.int(0, 359), 0.12, 0.85), fg = hex(rng.int(0, 359), 0.5, 0.25);
  const rows = (r: number) => new Array<number>(LINE_ROWS).fill(r);
  // The uneven line has the right average slope but wobbling runs (a 3 or a 1 among the 2s).
  const uneven = rows(2);
  const k = rng.int(1, 3);
  uneven[k] = 3; uneven[k + 1] = 1;
  if (difficulty >= 4) { uneven[k + 4] = 1; uneven[k + 5] = 3; } // a second wobble: subtler to spot
  const all = [
    { id: 'clean', runs: rows(2) },
    { id: 'uneven', runs: uneven },
    { id: 'steep', runs: rows(1) },
    { id: 'shallow', runs: rows(3) },
  ];
  const opts = rng.shuffle(difficulty <= 2 ? all.filter((o) => o.id !== 'uneven') : all);
  return {
    id: `${ctx.source}:iso-line-pick:${seed}`,
    skill: ['view.isometric'],
    type: 'pick-correct',
    difficulty,
    prompt: 'Which line is a correct **isometric edge**: a clean 2:1 line, two pixels across for every pixel down?',
    payload: { options: opts.map((o) => ({ id: o.id, image: lineImg(o.runs, fg, bg) })) },
    answer: 'clean',
    hint: 'Count the pixels in each row. The runs of a clean 2:1 line are all exactly 2 long.',
    explain: {
      correct: 'Every row is exactly 2 pixels long, so the line drops 1 px for every 2 px across (about 26.6 degrees). Isometric pixel art uses this 2:1 slope for every slanted edge, because it stays clean and the faces of the box line up.',
      perOption: {
        uneven: 'Most rows are 2 pixels long, but one is longer and one shorter. Those wobbles show as jaggies, and the edge will not line up with the others. All runs must be equal.',
        steep: 'This is a 1:1 line (45 degrees), a clean line but not an isometric one. A 2:1 line is flatter: two pixels across for each pixel down.',
        shallow: 'This is a 3:1 line, flatter than a 2:1 isometric edge. It is clean, but it is not the slope used for isometric pixel art.',
      },
      lessonRef: `${LESSON}#isometric`,
    },
    provenance: { generatorId: 'iso-line-pick', seed, params: { difficulty } },
  };
};

export const viewMixSpot: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const SIZE = 24, n = 4;
  const pool: View[] = difficulty <= 2 ? ['side', 'top-down', 'isometric'] : VIEWS;
  const majority = rng.pick(pool), oddView = rng.pick(pool.filter((v) => v !== majority)), odd = rng.int(0, n - 1);
  const s = 2 * rng.int(5, 7);
  const cells = Array.from({ length: n }, (_, i) => crate(i === odd ? oddView : majority, SIZE, s));
  const big: Grid = Array.from({ length: SIZE }, (_, y) => cells.flatMap((c) => c[y]!));
  const region: Pixel[] = [], keys = ['c0', 'c1', 'c2', 'c3', 'floor'], labels: number[] = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE * n; x++) {
    const k = Math.floor(x / SIZE), solid = big[y]![x] !== 0;
    labels.push(solid ? k : 4);
    if (k === odd && solid) region.push({ x, y });
  }
  const pos = ['first', 'second', 'third', 'fourth'];
  const perOption: Record<string, string> = { floor: 'That is the empty stage. Click the crate that is drawn from a different view.' };
  for (let i = 0; i < n; i++) if (i !== odd) perOption[`c${i}`] = `The ${pos[i]} crate is drawn in ${VIEW_LABEL[majority].toLowerCase()}, like most of the row.`;
  return {
    id: `${ctx.source}:view-mix-spot:${seed}`,
    skill: ['view.side', 'view.top-down', 'view.three-quarter', 'view.isometric'],
    type: 'click-pixel',
    difficulty,
    prompt: 'These four crates should all be drawn from the **same camera view**. One is from a different view. Click it.',
    payload: { image: clusterRef(big, boxColours(rng)), labels: { w: SIZE * n, keys, cells: labels } } satisfies ClickPixelPayload,
    answer: { regions: [region], tolerance: difficulty <= 2 ? 1 : 0 } satisfies ClickPixelAnswer,
    hint: 'Compare which faces show. Three crates share the same set of faces.',
    explain: {
      correct: `The ${pos[odd]} crate is drawn in ${VIEW_LABEL[oddView].toLowerCase()}; the others are ${VIEW_LABEL[majority].toLowerCase()}. ${WHY[majority].why} All the art in one scene must use one camera view, or the world stops looking like one place.`,
      perOption,
      lessonRef: `${LESSON}#mixing`,
    },
    provenance: { generatorId: 'view-mix-spot', seed, params: { difficulty, majority, oddView } },
  };
};
