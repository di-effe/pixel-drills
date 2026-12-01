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

  return {
    id: `${ctx.source}:fix-line:${seed}`,
    skill: isDouble ? ['lines.doubles'] : ['lines.jaggies', 'lines.ratios'],
    type: 'fix-pixels',
    difficulty,
    prompt: isDouble
      ? 'This line has a **double**: one pixel makes it look thicker. **Repair the line** in the editor, then check it.'
      : 'This line has a **jaggy**: one run is longer or shorter than the rest. **Repair the line** so its runs are even again, then check it.',
    payload,
    answer,
    hint: isDouble
      ? 'Erase (E) the pixel that touches its neighbours on a side, forming an L. The line stays connected at the corners.'
      : 'Count the run lengths along the long axis. Move pixels from the odd run to the neighbouring runs until the runs follow one rhythm (all the same, or two lengths alternating evenly).',
    explain: {
      correct: isDouble
        ? 'A pixel-perfect line has no doubles: each pixel touches the next only at a corner or along a straight run. Deleting the L-corner pixel removes the extra weight and keeps the line connected.'
        : 'Even runs read as a straight line. The odd run was a jaggy: the eye reads a kink where the rhythm breaks. Moving pixels between runs restores one steady ratio.',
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
