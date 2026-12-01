import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload } from '../questions/click-pixel';
import type { ImageRef } from '../render/image-ref';
import { buildLineOrThrow, lineColours, lineLength, LINE_PIXELS, LINE_SIZE, type BuiltLine, type Flaw } from '../render/lines';

/**
 * Generator `line-ratio-jaggies`: one straight 1-px line whose run lengths follow a steady rhythm, except one
 * run that is too long or too short. "Click the jaggy." Question type: `click-pixel`.
 * The odd run is verified with the same `findJaggies` analysis the graders use.
 */

/** Typical run lengths by difficulty: whole ratios first, then half-steps that alternate (2,3,2,3). */
const RATIOS: Record<number, number[]> = {
  1: [2, 3, 4],
  2: [2, 3, 4],
  3: [2, 2.5, 3, 3.5, 4],
  4: [1.5, 2, 2.5, 3, 3.5, 4],
  5: [1.5, 2, 2.5, 3, 3.5, 4],
};
const LENGTH: Record<number, [number, number]> = { 1: [24, 28], 2: [22, 28], 3: [20, 28], 4: [18, 28], 5: [16, 28] };

export const linePixelsRef = (l: BuiltLine, bg: string, fg: string): ImageRef =>
  ({ renderer: LINE_PIXELS, params: { bg, fg, pixels: l.pixels.map((p) => [p.x, p.y]) } });

export const lineRatioJaggies: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const ratio = rng.pick(RATIOS[difficulty]!);
  const [lo, hi] = LENGTH[difficulty]!;
  const length = lineLength(rng, ratio, lo, hi);
  const flaw: Flaw = rng.chance(0.5) ? 'long' : 'short';
  const line = buildLineOrThrow(rng, { length, ratio, flaw });
  const { bg, fg } = lineColours(rng);

  // Label every pixel so a wrong click can be explained: 0 background, 1 line, 2 the jaggy (the answer).
  const cells = new Array<number>(LINE_SIZE * LINE_SIZE).fill(0);
  for (const p of line.pixels) cells[p.y * LINE_SIZE + p.x] = 1;
  for (const p of line.flawPixels) cells[p.y * LINE_SIZE + p.x] = 2;
  const payload: ClickPixelPayload = { image: linePixelsRef(line, bg, fg), labels: { w: LINE_SIZE, keys: ['background', 'line', 'jaggy'], cells } };
  const answer: ClickPixelAnswer = { regions: [line.flawPixels], tolerance: difficulty <= 2 ? 1 : 0 };

  const norm = line.median;
  const odd = line.flawRun!;
  const kind = odd > norm ? 'longer' : 'shorter';
  return {
    id: `${ctx.source}:line-ratio-jaggies:${seed}`,
    skill: ['lines.jaggies', 'lines.ratios'],
    type: 'click-pixel',
    difficulty,
    prompt: 'This line should step down at a steady rhythm. **Click the jaggy**: the stretch that breaks the pattern.',
    payload,
    answer,
    hint: 'Count the pixels in each straight stretch (each run). Most runs have the same length; one differs.',
    explain: {
      correct:
        `Most runs are about ${norm} pixels long, but this one is ${odd}: ${kind} than its neighbours. ` +
        'A clean line keeps one rhythm of runs (a ratio such as 2:1 or 3:1); a run that breaks the rhythm shows as a bump or a kink, a jaggy.',
      perOption: {
        line: `That part of the line follows the rhythm of about ${norm} pixels per run. Compare the runs and find the one that differs.`,
        background: 'That is empty background. Click a pixel of the line.',
      },
      lessonRef: 'm01-lines/lessons/01-runs.md#jaggies',
    },
    provenance: { generatorId: 'line-ratio-jaggies', seed, params: { difficulty, ratio, length, flaw } },
  };
};
