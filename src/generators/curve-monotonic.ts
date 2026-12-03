import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload } from '../questions/click-pixel';
import { buildCurve, buildCurveOrThrow, randomCurveOptions, type BuiltCurve } from '../render/curves';
import type { ImageRef } from '../render/image-ref';
import { LINE_PIXELS, LINE_SIZE, lineColours } from '../render/lines';
import { traceCurve } from '../graders/analysis/curves';
import type { PixelImage } from '../core/registry';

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

type P = { x: number; y: number };
const asImage = (px: P[]): PixelImage => {
  const data = new Uint8ClampedArray(LINE_SIZE * LINE_SIZE * 4);
  for (const p of px) data[(p.y * LINE_SIZE + p.x) * 4 + 3] = 255;
  return { width: LINE_SIZE, height: LINE_SIZE, data };
};
const keyOf = (p: P) => `${p.x},${p.y}`;
/** Pixels in one set but not the other, both ways: where the bumped curve and the fixed one differ. */
const changed = (a: P[], b: P[]): P[] => {
  const ka = new Set(a.map(keyOf)), kb = new Set(b.map(keyOf));
  return [...a.filter((p) => !kb.has(keyOf(p))), ...b.filter((p) => !ka.has(keyOf(p)))];
};

/**
 * The explanation in numbers: the stretch lengths of the drawn curve, end to end, with the stretches that differ from the
 * fixed curve in bold, then the fixed curve's. Stretches are the straight pieces between diagonal steps (the end ones may be
 * partial). The bold part is found by comparing the two sequences (same start, same end), not by `findCurveBumps`: that
 * counts turns from one end, so it can spend the curve's one allowed turn on the bump and flag the real 45-degree turn instead.
 * `pixels` = the drawn pixels of the bold stretches (the "near miss" area around the moved pixel).
 */
export function bumpStory(curve: BuiltCurve): { runs: string; fixed: string; pair: string; pixels: P[] } {
  const t = traceCurve(asImage(curve.pixels)), f = traceCurve(asImage(curve.clean));
  const a = t.stretches, b = f.stretches;
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre]!.length === b[pre]!.length) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf]!.length === b[b.length - 1 - suf]!.length) suf++;
  const bold = a.slice(pre, a.length - suf);
  const runs = a.map((x, i) => (i >= pre && i < a.length - suf ? `**${x.length}**` : String(x.length))).join(', ').replace(/\*\*, \*\*/g, ', ');
  return { runs, fixed: b.map((x) => x.length).join(', '), pair: bold.map((x) => x.length).join(', '), pixels: bold.flatMap((x) => x.pixels) };
}

export const curveClickBump: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const [lo, hi] = SIZE[difficulty]!;
  const { bg, fg } = lineColours(rng);
  const curve = buildCurveOrThrow(rng, () => randomCurveOptions(rng, lo, hi, true));
  // The target is exact: the pixel that moved out of line, or the gap it left (the two spots where the drawn and the
  // fixed curve differ). The rest of the stretch that breaks the pattern is a near miss with its own explanation.
  const target = changed(curve.pixels, curve.clean);
  const story = bumpStory(curve);
  const cells = new Array<number>(LINE_SIZE * LINE_SIZE).fill(0);
  for (const p of curve.pixels) cells[p.y * LINE_SIZE + p.x] = 1;
  for (const p of story.pixels) cells[p.y * LINE_SIZE + p.x] = 2;
  for (const p of target) cells[p.y * LINE_SIZE + p.x] = 3;
  const payload: ClickPixelPayload = {
    image: ref(curve.pixels, bg, fg), labels: { w: LINE_SIZE, keys: ['background', 'curve', 'stretch', 'bump'], cells },
    solution: { image: ref(curve.clean, bg, fg), mark: target, caption: 'Fixed: the same curve without the bump' },
  };
  const answer: ClickPixelAnswer = { regions: [target], tolerance: 0 };
  return {
    id: `${ctx.source}:curve-click-bump:${seed}`,
    skill: ['lines.curves'],
    type: 'click-pixel',
    difficulty,
    prompt: 'This curve should keep turning in one smooth direction, but one pixel was pushed out of line. **Click that pixel**, or the gap where it should be.',
    payload,
    answer,
    hint: 'Count the straight stretches along the curve. They should shrink and then grow. Find where a stretch reverses that, then look for the one pixel that sticks out (or the step that is missing) there.',
    explain: {
      correct: `Read the curve as straight stretches, from one end to the other: ${story.runs}. A smooth curve's stretches change in one direction, getting shorter (or longer) step by step; they may turn around once, where the curve passes its steepest bend. The bold stretches, ${story.pair}, turn back against that trend, so the curve bulges there. The cause is one pixel pushed a step out of line (ringed), next to the gap where it belongs; moved back, the stretches read ${story.fixed}.`,
      perOption: {
        curve: 'This part of the curve follows the pattern: its stretches keep changing in the same direction as their neighbours. The bump is the ringed spot, where the pattern turns back.',
        stretch: 'Close: this pixel is in the stretch that breaks the pattern, but it is in the right place. The fault is one pixel: the ringed one, pushed out of line next to the gap where it belongs.',
        background: 'That is empty background. Click a pixel of the curve.',
      },
      lessonRef: 'm01-lines/lessons/02-curves-and-weight.md#curves',
    },
    provenance: { generatorId: 'curve-click-bump', seed, params: { difficulty } },
  };
};
