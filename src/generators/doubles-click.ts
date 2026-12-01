import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload } from '../questions/click-pixel';
import { buildLineOrThrow, lineColours, lineLength, LINE_SIZE } from '../render/lines';
import { linePixelsRef } from './line-ratio-jaggies';

/**
 * Generator `doubles-click`: a clean 1-px line with one extra pixel that makes an L-corner (a double).
 * "Click the pixel that makes the line look thicker." Question type: `click-pixel`.
 */
const RATIOS: Record<number, number[]> = { 1: [2, 3], 2: [2, 3, 4], 3: [2, 3, 4], 4: [1.5, 2, 2.5, 3, 4], 5: [1.5, 2, 2.5, 3, 4] };

export const doublesClick: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const ratio = rng.pick(RATIOS[difficulty]!);
  const line = buildLineOrThrow(rng, { length: lineLength(rng, ratio, 18, 28), ratio, flaw: 'double' });
  const { bg, fg } = lineColours(rng);

  const cells = new Array<number>(LINE_SIZE * LINE_SIZE).fill(0);
  for (const p of line.pixels) cells[p.y * LINE_SIZE + p.x] = 1;
  for (const p of line.flawPixels) cells[p.y * LINE_SIZE + p.x] = 2;
  const payload: ClickPixelPayload = { image: linePixelsRef(line, bg, fg), labels: { w: LINE_SIZE, keys: ['background', 'line', 'double'], cells } };
  const answer: ClickPixelAnswer = { regions: [line.flawPixels], tolerance: difficulty <= 2 ? 1 : 0 };

  return {
    id: `${ctx.source}:doubles-click:${seed}`,
    skill: ['lines.doubles'],
    type: 'click-pixel',
    difficulty,
    prompt: 'One pixel makes this thin line look thicker in one spot. **Click that extra pixel** (a double).',
    payload,
    answer,
    hint: 'A pixel-perfect line only touches the next pixel at a corner. Look for a pixel that touches its neighbours on a side, forming an L.',
    explain: {
      correct:
        'This pixel sits at the inside of an L-corner: it touches one neighbour above or below and another beside it. ' +
        'That is a double. Removing it leaves the line connected, so it only adds weight. A pixel-perfect 1-px line has no doubles.',
      perOption: {
        line: 'That pixel is a normal part of the line: it joins its neighbours only at a corner or along a straight run. Look for the pixel that forms an L.',
        background: 'That is empty background. Click a pixel of the line.',
      },
      lessonRef: 'm01-lines/lessons/01-runs.md#doubles',
    },
    provenance: { generatorId: 'doubles-click', seed, params: { difficulty, ratio } },
  };
};
