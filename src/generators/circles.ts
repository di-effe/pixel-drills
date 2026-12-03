import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload } from '../questions/click-pixel';
import { buildCircle, buildCircleOrThrow, type BuiltCircle, type CircleFlaw } from '../render/circles';
import type { ImageRef } from '../render/image-ref';
import { LINE_PIXELS, LINE_SIZE, lineColours } from '../render/lines';

/**
 * Generators on circles (module M02), built on `render/circles.ts`:
 * - `circle-pick-best` (`pick-correct`): four discs of one diameter, one clean, three flawed in different ways.
 * - `circle-click-bump` (`click-pixel`): one disc with a single extra (or missing) edge pixel; click it.
 */
const SIZE: Record<number, [number, number]> = { 1: [14, 24], 2: [12, 24], 3: [10, 22], 4: [8, 20], 5: [5, 16] };
const ref = (c: BuiltCircle, bg: string, fg: string): ImageRef =>
  ({ renderer: LINE_PIXELS, params: { bg, fg, pixels: c.pixels.map((p) => [p.x, p.y]) } });

const FLAW_TEXT: Record<Exclude<CircleFlaw, 'none'>, string> = {
  square: 'The corners are not trimmed enough, so the sides look flat and the shape drifts toward a rounded square.',
  pointy: 'The corners are trimmed too much, so the shape drifts toward a diamond with pointed tops and sides.',
  bump: 'One extra pixel sticks out of the edge. It breaks the symmetry, so the eye catches a bump.',
  dent: 'One pixel is missing from the edge. It breaks the symmetry, so the eye catches a notch.',
};
const FLAWS: Exclude<CircleFlaw, 'none'>[] = ['square', 'pointy', 'bump', 'dent'];

export const circlePickBest: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const [lo, hi] = SIZE[difficulty]!;
  const { bg, fg } = lineColours(rng);
  let d = 0, kinds: BuiltCircle[] | undefined;
  for (let attempt = 0; attempt < 60 && !kinds; attempt++) {
    d = rng.int(lo, hi);
    const flawed: BuiltCircle[] = [];
    for (const f of rng.shuffle([...FLAWS])) {
      const c = buildCircle(rng, d, f);
      if (c && !flawed.some((o) => JSON.stringify(o.pixels) === JSON.stringify(c.pixels))) flawed.push(c);
      if (flawed.length === 3) break;
    }
    if (flawed.length === 3) kinds = [buildCircleOrThrow(rng, d, 'none'), ...flawed];
  }
  if (!kinds) throw new Error(`circle-pick-best: no usable circle size for seed ${seed}`);
  const order = rng.shuffle(kinds);
  const options = order.map((o, i) => ({ id: String(i), image: ref(o, bg, fg) }));
  const perOption: Record<string, string> = {};
  order.forEach((o, i) => { if (o.flaw !== 'none') perOption[String(i)] = FLAW_TEXT[o.flaw as Exclude<CircleFlaw, 'none'>]; });
  return {
    id: `${ctx.source}:circle-pick-best:${seed}`,
    skill: ['shapes.circles'],
    type: 'pick-correct',
    difficulty,
    prompt: 'Which one is the **best circle**?',
    payload: { options },
    answer: String(order.findIndex((o) => o.flaw === 'none')),
    hint: 'A good circle is the same on all four sides. Check each edge pixel against its mirror image, then check the corners.',
    explain: {
      correct: 'This one is symmetric left-right and top-bottom, and its corners are trimmed by steadily shrinking steps: long flat run at the top, then shorter runs, then steeper ones. That is what makes a pixel circle read as round.',
      perOption,
      lessonRef: 'm02-shapes/lessons/01-circles.md#circles',
    },
    provenance: { generatorId: 'circle-pick-best', seed, params: { difficulty, d } },
  };
};

export const circleClickBump: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const [lo, hi] = SIZE[difficulty]!;
  const { bg, fg } = lineColours(rng);
  const d = rng.int(Math.max(lo, 9), Math.max(hi, 12));
  const flaw: CircleFlaw = rng.chance(0.6) ? 'bump' : 'dent';
  const c = buildCircleOrThrow(rng, d, flaw, { x: rng.int(2, LINE_SIZE - d - 2), y: rng.int(2, LINE_SIZE - d - 2) });
  const cells = new Array<number>(LINE_SIZE * LINE_SIZE).fill(0);
  for (const p of c.pixels) cells[p.y * LINE_SIZE + p.x] = 1;
  for (const p of c.flawPixels) cells[p.y * LINE_SIZE + p.x] = 2;
  const payload: ClickPixelPayload = {
    image: ref(c, bg, fg), labels: { w: LINE_SIZE, keys: ['background', 'circle', 'flaw'], cells },
    solution: { image: { renderer: LINE_PIXELS, params: { bg, fg, pixels: c.clean.map((q) => [q.x, q.y]) } }, mark: c.flawPixels, caption: flaw === 'bump' ? 'Fixed: the extra pixel removed' : 'Fixed: the missing pixel filled in' },
  };
  const answer: ClickPixelAnswer = { regions: [c.flawPixels], tolerance: difficulty <= 2 ? 1 : 0 };
  const what = flaw === 'bump' ? 'an extra pixel sticks out of the edge' : 'a pixel is missing from the edge';
  // Where the flaw is, in words, and where its mirror partner sits (left-right mirror; up-down if it is on the middle column).
  const p = c.flawPixels[0]!, ox = Math.min(...c.clean.map((q) => q.x)), oy = Math.min(...c.clean.map((q) => q.y));
  const dx = p.x + 0.5 - (ox + d / 2), dy = p.y + 0.5 - (oy + d / 2);
  const side = [dy < -d / 6 ? 'top' : dy > d / 6 ? 'bottom' : '', dx < -d / 6 ? 'left' : dx > d / 6 ? 'right' : ''].filter(Boolean).join('-') || 'top';
  const mirrorX = 2 * ox + d - 1 - p.x, upDown = mirrorX === p.x;
  const partner = upDown ? 'the same spot on the opposite side, mirrored top to bottom' : 'the same row on the opposite side, mirrored left to right';
  const partnerState = flaw === 'bump' ? 'has no pixel there' : 'is filled';
  return {
    id: `${ctx.source}:circle-click-bump:${seed}`,
    skill: ['shapes.circles'],
    type: 'click-pixel',
    difficulty,
    prompt: 'This circle has **one flaw** on its edge. Click the pixel that is wrong: the extra one, or the empty spot where one is missing.',
    payload,
    answer,
    hint: 'Compare opposite sides of the circle. The flaw is the one place that has no mirror image.',
    explain: {
      correct: `On the ${side} edge ${what}. Check it against its mirror partner, ${partner}: the circle ${partnerState}. A clean pixel circle is the same on both sides, left and right and top and bottom, so one pixel that has no match on the other side is the flaw.`,
      perOption: {
        circle: 'This pixel is fine: the circle has a matching pixel in the mirrored spot on the other side. The flaw is the ringed spot on the edge.',
        background: 'That is background far from the edge. The flaw sits on the circle outline.',
      },
      lessonRef: 'm02-shapes/lessons/01-circles.md#symmetry',
    },
    provenance: { generatorId: 'circle-click-bump', seed, params: { difficulty, d, flaw } },
  };
};
