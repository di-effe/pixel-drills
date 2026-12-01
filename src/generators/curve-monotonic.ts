import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload } from '../questions/click-pixel';
import { buildCurve, buildCurveOrThrow, randomCurveOptions, type BuiltCurve } from '../render/curves';
import type { ImageRef } from '../render/image-ref';
import { LINE_PIXELS, LINE_SIZE, lineColours } from '../render/lines';

/**
 * Generators on curves (module M01), both built on a quarter arc whose planted bump is verified by the
 * `curve-monotonic` grader's own analysis:
 * - `curve-monotonic` (`pick-correct`): four arcs of one size and orientation, one smooth, three with a bump.
 * - `curve-click-bump` (`click-pixel`): one arc with a bump; click where it breaks the curve.
 */
const SIZE: Record<number, [number, number]> = { 1: [16, 24], 2: [14, 24], 3: [12, 24], 4: [10, 24], 5: [9, 24] };
const ref = (pixels: { x: number; y: number }[], bg: string, fg: string): ImageRef =>
  ({ renderer: LINE_PIXELS, params: { bg, fg, pixels: pixels.map((p) => [p.x, p.y]) } });

export const curveMonotonic: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const [lo, hi] = SIZE[difficulty]!;
  const { bg, fg } = lineColours(rng);
  // Pick an arc size whose clean version is smooth and has room for three different bumps; retry the whole set if not.
  let base = randomCurveOptions(rng, lo, hi, false);
  let kinds: { bump: boolean; curve: BuiltCurve }[] | undefined;
  for (let attempt = 0; attempt < 60 && !kinds; attempt++) {
    base = randomCurveOptions(rng, lo, hi, false);
    const shared = { ...base, centre: true };
    const clean = buildCurve(rng, shared);
    if (!clean) continue;
    const bumpy: BuiltCurve[] = [];
    for (let tries = 0; tries < 30 && bumpy.length < 3; tries++) {
      const c = buildCurve(rng, { ...shared, bump: true });
      if (c && !bumpy.some((o) => JSON.stringify(o.pixels) === JSON.stringify(c.pixels))) bumpy.push(c);
    }
    if (bumpy.length === 3) kinds = [{ bump: false, curve: clean }, ...bumpy.map((curve) => ({ bump: true, curve }))];
  }
  if (!kinds) throw new Error(`curve-monotonic: no usable arc found for seed ${seed}`);
  const order = rng.shuffle(kinds);
  const options = order.map((o, i) => ({ id: String(i), image: ref(o.curve.pixels, bg, fg) }));
  const answer = String(order.findIndex((o) => !o.bump));
  const perOption: Record<string, string> = {};
  order.forEach((o, i) => { if (o.bump) perOption[String(i)] = 'The run lengths change direction in the middle of this curve: it flattens or bulges where it should keep turning. That is a bump.'; });
  return {
    id: `${ctx.source}:curve-monotonic:${seed}`,
    skill: ['lines.curves'],
    type: 'pick-correct',
    difficulty,
    prompt: 'Which curve is **smooth**?',
    payload: { options },
    answer,
    hint: 'Follow the curve and count each straight stretch. In a smooth curve the stretches get shorter toward the turn and longer after it, never back and forth.',
    explain: {
      correct: 'The straight stretches change steadily: shorter and shorter toward the 45° point, then longer again. No stretch reverses the trend, so the eye reads one smooth curve.',
      perOption,
      lessonRef: 'm01-lines/lessons/02-curves-and-weight.md#curves',
    },
    provenance: { generatorId: 'curve-monotonic', seed, params: { difficulty, rx: base.rx, ry: base.ry } },
  };
};

export const curveClickBump: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const [lo, hi] = SIZE[difficulty]!;
  const { bg, fg } = lineColours(rng);
  const curve = buildCurveOrThrow(rng, () => randomCurveOptions(rng, lo, hi, true));
  const cells = new Array<number>(LINE_SIZE * LINE_SIZE).fill(0);
  for (const p of curve.pixels) cells[p.y * LINE_SIZE + p.x] = 1;
  for (const p of curve.bumpPixels) cells[p.y * LINE_SIZE + p.x] = 2;
  const payload: ClickPixelPayload = { image: ref(curve.pixels, bg, fg), labels: { w: LINE_SIZE, keys: ['background', 'curve', 'bump'], cells } };
  const answer: ClickPixelAnswer = { regions: [curve.bumpPixels], tolerance: difficulty <= 2 ? 1 : 0 };
  return {
    id: `${ctx.source}:curve-click-bump:${seed}`,
    skill: ['lines.curves'],
    type: 'click-pixel',
    difficulty,
    prompt: 'This curve should keep turning in one smooth direction. **Click the bump**: where the stretches stop following the pattern.',
    payload,
    answer,
    hint: 'Count the straight stretches along the curve. They should shrink and then grow. Find where a stretch reverses that.',
    explain: {
      correct: 'Here the run lengths reverse their trend: the curve flattens or bulges where it should keep turning. Smooth curves change their run lengths one step at a time, in one direction.',
      perOption: {
        curve: 'This part follows the smooth change of run lengths. Look for the stretch that reverses it.',
        background: 'That is empty background. Click a pixel of the curve.',
      },
      lessonRef: 'm01-lines/lessons/02-curves-and-weight.md#curves',
    },
    provenance: { generatorId: 'curve-click-bump', seed, params: { difficulty } },
  };
};
