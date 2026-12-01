import type { Generator } from '../core/registry';
import type { Difficulty, QuestionInstance } from '../core/types';
import { discMask, maskPixels } from '../graders/analysis/circles';
import type { DrawToSpecAnswer } from '../questions/draw-to-spec';
import type { EditorPayload } from '../ui/mini-editor';
import { lineColours, pixelsFromRuns } from '../render/lines';

/**
 * Drawing drills for the in-app mini editor (`draw-to-spec`):
 *  - `draw-circle`: a filled circle of a given diameter (judged by `circle-clean`).
 *  - `draw-line-ratio`: a 1-px line with a given ratio, e.g. 3:1 (judged by `line-consistency` + `doubles`).
 */
const GRID = 24;
const blank = (): number[] => new Array<number>(GRID * GRID).fill(0);

const SIZES: Record<number, number[]> = { 1: [4, 5, 6], 2: [5, 6, 7, 8], 3: [7, 8, 9, 10], 4: [9, 10, 11, 12, 13], 5: [12, 13, 14, 15, 16] };

export const drawCircle: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const d = rng.pick(SIZES[difficulty]!);
  const { bg, fg } = lineColours(rng);
  const solution = blank();
  const ox = Math.floor((GRID - d) / 2), oy = Math.floor((GRID - d) / 2);
  for (const p of maskPixels(discMask(d))) solution[(p.y + oy) * GRID + p.x + ox] = 1;
  const payload: EditorPayload = { w: GRID, h: GRID, bg, palette: [fg], cells: blank() };
  const answer: DrawToSpecAnswer = {
    checks: [{ grader: 'circle-clean', count: 1, sizes: [d], minSize: 2 }, { grader: 'orphans', max: 0 }],
    minPixels: Math.floor(d * d * 0.5),
    solution,
  };
  return {
    id: `${ctx.source}:draw-circle:${seed}`,
    skill: ['shapes.circles'],
    type: 'draw-to-spec',
    difficulty,
    prompt: `Draw a **filled circle ${d} px across** (${d} wide and ${d} tall), then check it.`,
    payload,
    answer,
    hint: 'Start from a square of that size and trim the corners in steady steps. The shape must be the same when flipped left to right and top to bottom.',
    explain: {
      correct: `A clean ${d} px circle is symmetric on both axes, and its edge runs change steadily from the flat sides to the diagonal: the longest runs at the top, bottom and sides, shorter ones toward the corners, with no step that jumps back.`,
      perOption: {
        empty: 'Not enough is drawn. Fill the circle, not only its outline.',
        other: 'The shape is not a clean circle of that size: check that it is exactly as wide as tall, symmetric when flipped, and close to a round disc (trim the corners of a square in steady steps).',
        orphan: 'A stray single pixel sits apart from its neighbours. Remove it or join it to the shape.',
      },
      lessonRef: 'm02-shapes/lessons/01-circles.md#circles',
    },
    provenance: { generatorId: 'draw-circle', seed, params: { difficulty, d } },
  };
};

const RATIOS: Record<number, number[]> = { 1: [2, 3], 2: [2, 3, 4], 3: [2, 3, 4, 5], 4: [3, 4, 5], 5: [3, 4, 5] };

export const drawLineRatio: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const n = rng.pick(RATIOS[difficulty]!);
  // The whole line must fit in the grid (n <= 5 gives >= 4 runs). The length varies too, so there are about ten different tasks, not four.
  const maxRuns = Math.min(Math.floor((GRID - 3) / n), difficulty <= 2 ? 5 : 7);
  const runs = rng.int(Math.max(4, maxRuns - 2), maxRuns);
  const { bg, fg } = lineColours(rng);
  const solution = blank();
  for (const p of pixelsFromRuns(new Array<number>(runs).fill(n))) solution[(p.y + 2) * GRID + p.x + 2] = 1;
  const payload: EditorPayload = { w: GRID, h: GRID, bg, palette: [fg], cells: blank() };
  const answer: DrawToSpecAnswer = {
    checks: [{ grader: 'line-consistency', ratio: `${n}:1`, maxJaggies: 0 }, { grader: 'doubles', max: 0 }],
    minPixels: n * (runs - 1),
    solution,
  };
  return {
    id: `${ctx.source}:draw-line-ratio:${seed}`,
    skill: ['lines.ratios', 'lines.straight'],
    type: 'draw-to-spec',
    difficulty,
    prompt: `Draw a **${n}:1 line**: every run is ${n} pixels long, then one step up or down. Make it at least ${runs} runs long (about ${n * runs} pixels across). Any direction is fine.`,
    payload,
    answer,
    hint: `Draw ${n} pixels in a row, step one pixel up or down, and repeat. Keep every run exactly ${n} long, and touch the next run only at a corner.`,
    explain: {
      correct: `In a ${n}:1 line every run has the same length (${n}), so the eye reads one steady slope. Runs that vary read as jaggies, and a pixel touching its neighbours on a side makes a double.`,
      perOption: {
        empty: 'Not enough is drawn: make the line longer so the rhythm is visible (several runs).',
        jaggy: `A run is longer or shorter than ${n}. Compare it with its neighbours: every interior run should be exactly ${n}.`,
        double: 'A pixel makes an L-corner with its neighbours, so the line looks thicker there. Remove it: neighbouring runs should touch only at a corner.',
        other: `This is not a single clean 1-px ${n}:1 line: check for gaps, thick spots, stray pixels, or runs of the wrong length.`,
        orphan: 'A stray pixel sits apart from the line. Remove it.',
      },
      lessonRef: 'm01-lines/lessons/01-runs.md#ratios',
    },
    provenance: { generatorId: 'draw-line-ratio', seed, params: { difficulty, n, runs } },
  };
};
