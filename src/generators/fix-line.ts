import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { FixPixelsAnswer, FixPixelsPayload } from '../questions/fix-pixels';
import { buildLineOrThrow, lineColours, lineLength, LINE_SIZE, type Flaw } from '../render/lines';

/**
 * Generator `fix-line`: a 1-px line with one planted flaw, repaired in the mini editor (`fix-pixels`).
 * Difficulty 1-2: a double (delete the extra corner pixel). 3+: a run that is too long or too short
 * (move pixels so the runs are even again). Passing = the `doubles` and `line-consistency` graders agree.
 */
const RATIOS: Record<number, number[]> = { 1: [2, 3], 2: [2, 3, 4], 3: [2, 3, 4], 4: [2, 2.5, 3, 4], 5: [1.5, 2, 2.5, 3, 4] };
const LENGTH: Record<number, [number, number]> = { 1: [16, 20], 2: [16, 22], 3: [16, 22], 4: [16, 24], 5: [16, 24] };

export const fixLine: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const ratio = rng.pick(RATIOS[difficulty]!);
  const flaw: Flaw = difficulty <= 2 ? 'double' : rng.chance(0.5) ? 'long' : 'short';
  const [lo, hi] = LENGTH[difficulty]!;
  // exactLength: the repaired line has the same endpoints as the flawed one, so a repair never has to grow or shrink it.
  const line = buildLineOrThrow(rng, { length: lineLength(rng, ratio, lo, hi), ratio, flaw, exactLength: true });
  const { bg, fg } = lineColours(rng);

  const cells = new Array<number>(LINE_SIZE * LINE_SIZE).fill(0);
  for (const p of line.pixels) cells[p.y * LINE_SIZE + p.x] = 1;
  const solution = new Array<number>(LINE_SIZE * LINE_SIZE).fill(0);
  for (const p of line.clean) solution[p.y * LINE_SIZE + p.x] = 1;
  const payload: FixPixelsPayload = { w: LINE_SIZE, h: LINE_SIZE, bg, palette: [fg], cells };
  const answer: FixPixelsAnswer = {
    checks: [{ grader: 'doubles', max: 0 }, { grader: 'line-consistency', maxJaggies: 0 }],
    minPixels: Math.floor(line.clean.length * 0.8),
    solution,
  };
  const isDouble = line.flaw === 'double';
  // The runs as the learner will count them, with the odd one in bold. They are counted from the end that leaves the odd
  // run in the second half, so the recipe (erase from the odd run to the far end, redraw) redraws the shorter part.
  // `line.pixels` and `line.runs` share one order: pixels[0] starts runs[0].
  const oddAt = line.runs.findIndex((n, k) => k > 0 && k < line.runs.length - 1 && n === line.flawRun);
  const flip = oddAt >= 0 && oddAt < (line.runs.length - 1) / 2;
  const shown = flip ? [...line.runs].reverse() : line.runs, odd = flip ? line.runs.length - 1 - oddAt : oddAt;
  const runsText = shown.map((n, k) => (k === odd ? `**${n}**` : String(n))).join(', ');
  const half = !Number.isInteger(ratio);
  const a0 = line.pixels[flip ? line.pixels.length - 1 : 0]!, a1 = line.pixels[flip ? 0 : line.pixels.length - 1]!;
  const tall = Math.abs(a1.y - a0.y) > Math.abs(a1.x - a0.x);
  const from = tall ? (a0.y < a1.y ? 'top' : 'bottom') : a0.x < a1.x ? 'left' : 'right';
  const to = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[from];
  const rhythm = half ? `the alternating ${Math.floor(ratio)}, ${Math.ceil(ratio)} rhythm of the rest of the line` : `runs of ${line.median}`;

  return {
    id: `${ctx.source}:fix-line:${seed}`,
    skill: isDouble ? ['lines.doubles'] : ['lines.jaggies', 'lines.ratios'],
    type: 'fix-pixels',
    difficulty,
    prompt: isDouble
      ? 'This line has a **double**: one extra pixel sits in the corner of an L and makes the line look thicker there. **Repair the line**: erase that one pixel (click it, or use the Eraser), then press Check.'
      : `This line has a **jaggy**. Its runs, counted from the ${from} end, are ${runsText}: one run is ${line.flawRun} where the others are ${half ? `${Math.floor(ratio)} and ${Math.ceil(ratio)}` : line.median}. **Repair the line**. Erasing one pixel will not fix it: (1) erase the line from the odd run to the ${to} end, then (2) redraw that part with ${rhythm}, one single step between runs, like the start of the line. Then press Check.`,
    payload,
    answer,
    hint: isDouble
      ? 'Erase (E) the pixel that touches its neighbours on a side, forming an L. The line stays connected at the corners.'
      : `Find the run of ${line.flawRun} first. Erase it and everything after it, then draw the rest again run by run: ${half ? `${Math.floor(ratio)}, ${Math.ceil(ratio)}, ${Math.floor(ratio)}…` : `${line.median} pixels, one step, ${line.median} pixels…`}`,
    explain: {
      correct: isDouble
        ? 'A pixel-perfect line has no doubles: each pixel touches the next only at a corner or along a straight run. Deleting the L-corner pixel removes the extra weight and keeps the line connected.'
        : `Even runs read as a straight line. The run of ${line.flawRun} broke the rhythm, so the eye saw a kink there: a jaggy. Redrawing that part with ${rhythm} restores one steady ratio.`,
      perOption: {
        jaggy: 'A run still breaks the rhythm. Compare each interior run with its neighbours: they should match, or alternate evenly (like 2-3-2-3).',
        double: 'There is still a pixel that touches its neighbours on a side and above/below, forming an L-corner. Erase it.',
        empty: 'Too much of the line is gone. Repair the line by moving or removing single pixels, not by deleting it.',
        unchanged: 'Nothing was changed. Find the flaw first: a pixel that forms an L, or a run that is longer or shorter than the others.',
        other: 'The line is no longer a clean 1-px line: check for gaps, thick spots or stray pixels.',
      },
      lessonRef: 'm01-lines/lessons/01-runs.md#jaggies',
    },
    provenance: { generatorId: 'fix-line', seed, params: { difficulty, ratio, flaw } },
  };
};
