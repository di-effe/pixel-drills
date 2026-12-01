import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload, Pixel } from '../questions/click-pixel';
import { clusterRef, type Grid } from '../render/clusters';
import { hsvToRgb, rgbToHex } from '../render/colour';
import { repeatGrid, withSeam, wrappedTile } from '../render/tiles';

/**
 * Tile drills (module M11), on small cluster textures:
 *  - `seam-spot` (`click-pixel`): a 3x3 repeat of a tile with a seam; click the seam.
 *  - `tile-wrap-pick` (`pick-correct`): which tile repeats cleanly? The others show a seam.
 *  - `repetition-ab` (`pick-correct`): which tile hides its repetition better when it is repeated?
 */
const SIZE: Record<number, number> = { 1: 12, 2: 12, 3: 14, 4: 16, 5: 16 };
/** How much darker the seam colour is than the base: large at difficulty 1, subtle at 5. */
const SEAM_DROP: Record<number, number> = { 1: 0.3, 2: 0.22, 3: 0.16, 4: 0.12, 5: 0.09 };

function colours(rng: Rng, difficulty: number): string[] {
  const hue = rng.int(0, 359), v = 0.5 + rng.next() * 0.1;
  return [
    rgbToHex(hsvToRgb([hue, 0.45, v])),
    rgbToHex(hsvToRgb([(hue + rng.int(15, 40)) % 360, 0.4, v + 0.28])),
    rgbToHex(hsvToRgb([hue, 0.5, v - SEAM_DROP[difficulty]!])),
  ];
}
const tileOf = (rng: Rng, n: number): Grid => wrappedTile(rng, n, Math.round(n * n / 22), 5);

export const seamSpot: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const n = SIZE[difficulty]!, cols = colours(rng, difficulty);
  const tile = withSeam(tileOf(rng, n)), big = repeatGrid(tile, 3, 3);
  const region: Pixel[] = [], cells: number[] = [];
  big.forEach((row, y) => row.forEach((v, x) => { const seam = v === 2; cells.push(seam ? 2 : v === 1 ? 1 : 0); if (seam) region.push({ x, y }); }));
  const payload: ClickPixelPayload = { image: clusterRef(big, cols), labels: { w: n * 3, keys: ['texture', 'detail', 'seam'], cells } };
  const answer: ClickPixelAnswer = { regions: [region], tolerance: difficulty <= 2 ? 1 : 0 };
  return {
    id: `${ctx.source}:seam-spot:${seed}`,
    skill: ['tiles.seamless'],
    type: 'click-pixel',
    difficulty,
    prompt: 'This is one tile repeated 3×3. Its edges do not match, so a **seam** shows where the copies meet. Click the seam.',
    payload,
    answer,
    hint: 'A seam is a straight line that repeats every tile width. Look for a row or column that does not belong to the texture.',
    explain: {
      correct: 'The last row and column of the tile are a different colour from the texture around them, so a line appears at every join. In a seamless tile the right edge must continue into the left edge, and the bottom into the top.',
      perOption: {
        texture: 'That is plain texture. The seam is a straight line that repeats at every tile width.',
        detail: 'That is one of the texture details, which wrap around the tile properly. Look for a line that does not belong.',
      },
      lessonRef: 'm11-tiles/lessons/01-seamless.md#seams',
    },
    provenance: { generatorId: 'seam-spot', seed, params: { difficulty } },
  };
};

export const tileWrapPick: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const n = SIZE[difficulty]!, cols = colours(rng, difficulty);
  const count = difficulty <= 2 ? 3 : 4;
  const tiles = Array.from({ length: count }, (_, i) => ({ id: `t${i}`, tile: tileOf(rng, n) }));
  const good = rng.int(0, count - 1);
  const opts = tiles.map((t, i) => ({ id: t.id, grid: repeatGrid(i === good ? t.tile : withSeam(t.tile), 2, 2) }));
  return {
    id: `${ctx.source}:tile-wrap-pick:${seed}`,
    skill: ['tiles.seamless', 'tiles.repetition'],
    type: 'pick-correct',
    difficulty,
    prompt: 'Each picture is a tile repeated 2×2. Which tile is **seamless**?',
    payload: { options: opts.map((o) => ({ id: o.id, image: clusterRef(o.grid, cols) })) },
    answer: `t${good}`,
    hint: 'Look for a straight line that repeats at the tile width. The seamless tile has no such line.',
    explain: {
      correct: 'Its texture runs across the joins without a break: the right edge continues into the left edge and the bottom into the top.',
      perOption: Object.fromEntries(tiles.filter((_, i) => i !== good).map((t) => [t.id, 'A row and a column of a different colour show at every join. The edges do not match, so the tile is not seamless.'])),
      lessonRef: 'm11-tiles/lessons/01-seamless.md#seams',
    },
    provenance: { generatorId: 'tile-wrap-pick', seed, params: { difficulty } },
  };
};

export const repetitionAb: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const n = 16, cols = colours(rng, 1).slice(0, 2);
  const calm = wrappedTile(rng, n, 12, 4);
  // A tile with one big, distinctive blob: it shows up in every copy and gives the repetition away.
  const loud = wrappedTile(rng, n, 1, 3);
  const cx = rng.int(4, n - 6), cy = rng.int(4, n - 6), w = rng.int(3, 4), h = rng.int(3, 4);
  for (let y = cy; y < cy + h; y++) for (let x = cx; x < cx + w; x++) loud[y]![x] = 1;
  const pair = rng.shuffle([{ id: 'calm', g: calm }, { id: 'loud', g: loud }]);
  return {
    id: `${ctx.source}:repetition-ab:${seed}`,
    skill: ['tiles.repetition'],
    type: 'pick-correct',
    difficulty,
    prompt: 'Both tiles are seamless and repeated 3×3. Which one **hides its repetition better**?',
    payload: { options: pair.map((o) => ({ id: o.id, image: clusterRef(repeatGrid(o.g, 3, 3), cols) })) },
    answer: 'calm',
    hint: 'Does one feature stand out so much that you can spot it in every copy?',
    explain: {
      correct: 'The texture is made of many small, similar marks, so no single feature is memorable. The eye cannot tell where one copy ends and the next begins.',
      perOption: { loud: 'One large, distinctive blob appears in every copy, in a regular grid. The eye spots it at once and the repetition is obvious. Keep tile details small and evenly spread, or use variants.' },
      lessonRef: 'm11-tiles/lessons/01-seamless.md#repetition',
    },
    provenance: { generatorId: 'repetition-ab', seed, params: { difficulty } },
  };
};
