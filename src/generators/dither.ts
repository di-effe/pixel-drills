import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import { hsvToRgb, rgbToHex } from '../render/colour';
import { ditherRef, gradientCells, patternCells, type PatternId } from '../render/dither';

/**
 * Dithering drills (module M08), on two-colour patterns:
 *  - `dither-identify-pattern` (`spot-error`): checkerboard, Bayer (ordered), lines, or noise?
 *  - `dither-percentage` (`slider-estimate`): how much of a Bayer 4x4 pattern is the light colour?
 *  - `dither-good-bad` (`pick-correct`): which gradient is dithered cleanly?
 */
function colours(rng: Rng): { a: string; b: string } {
  const hue = rng.int(0, 359);
  return { a: rgbToHex(hsvToRgb([hue, 0.55, 0.25 + rng.next() * 0.1])), b: rgbToHex(hsvToRgb([(hue + rng.int(20, 60)) % 360, 0.35 + rng.next() * 0.2, 0.9 + rng.next() * 0.1])) };
}

const NAMES: Record<string, string> = { checker: 'Checkerboard (50%)', bayer: 'Ordered (Bayer) pattern', lines: 'Alternate lines', noise: 'Random noise' };
const SIZE: Record<number, number> = { 1: 20, 2: 18, 3: 16, 4: 14, 5: 12 };

export const ditherIdentifyPattern: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const ids = ['checker', 'bayer', 'lines', 'noise'];
  const answer = rng.pick(ids);
  const n = SIZE[difficulty]!;
  const { a, b } = colours(rng);
  const cells = answer === 'bayer' ? patternCells('bayer4', n, n, rng.pick([0.25, 0.75]))
    : answer === 'noise' ? patternCells('noise', n, n, 0.5, rng)
      : patternCells(answer as PatternId, n, n, 0.5);
  return {
    id: `${ctx.source}:dither-identify-pattern:${seed}`,
    skill: ['dither.patterns'],
    type: 'spot-error',
    difficulty,
    prompt: 'Which **dither pattern** is this?',
    payload: { image: ditherRef(cells, a, b), options: ids.map((id) => ({ id, label: NAMES[id]! })) },
    answer,
    hint: 'Check the rhythm: does it repeat in a tidy grid (ordered), alternate every pixel (checkerboard), alternate rows (lines), or have no rhythm at all (noise)?',
    explain: {
      correct: {
        checker: 'Every light pixel is surrounded on four sides by dark ones: a checkerboard, the 50% pattern.',
        bayer: 'A repeating 4x4 tile where light pixels are spread as evenly as possible: an ordered (Bayer) pattern. At 25% or 75% it is the only tidy option that is not a line pattern.',
        lines: 'Whole rows alternate between the two colours: a line pattern, 50% coverage.',
        noise: 'There is no repeating tile, so the pixels fall in clumps and gaps: random noise. It tends to look dirty at small sizes.',
      }[answer]!,
      perOption: {
        checker: 'A checkerboard has light pixels touching only at corners, in a perfect alternating grid. This image does not.',
        bayer: 'An ordered pattern repeats in a small tile with evenly spread pixels, but not as a plain checkerboard or rows.',
        lines: 'A line pattern alternates whole rows. This image does not.',
        noise: 'Noise has no repeating tile. This image repeats.',
      },
      lessonRef: 'm08-dithering/lessons/01-patterns.md#patterns',
    },
    provenance: { generatorId: 'dither-identify-pattern', seed, params: { difficulty, answer } },
  };
};

export const ditherPercentage: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const tolerance = ({ 1: 15, 2: 12, 3: 10, 4: 7, 5: 5 } as Record<number, number>)[difficulty]!;
  const k = rng.int(1, 15); // 1/16 .. 15/16 light pixels in a Bayer 4x4 tile
  const { a, b } = colours(rng);
  const cells = patternCells('bayer4', 16, 16, k / 16);
  const value = Math.round((k / 16) * 100);
  return {
    id: `${ctx.source}:dither-percentage:${seed}`,
    skill: ['dither.patterns', 'dither.gradients'],
    type: 'slider-estimate',
    difficulty,
    prompt: 'About **what share of the pixels** are the light colour? 0% is all dark, 100% is all light.',
    payload: { min: 0, max: 100, step: 1, unit: '%', tolerance, start: 50, image: ditherRef(cells, a, b) },
    answer: value,
    hint: 'Look at one 4x4 tile. Count the light pixels out of 16, or compare with the 50% checkerboard: more or fewer light pixels?',
    explain: {
      correct: `The light colour covers ${k} of every 16 pixels, ${value}%. Ordered dithering fakes in-between tones by changing this coverage: more light pixels make a lighter tone.`,
      perOption: {
        low: `You guessed too low. Count the light pixels in one 4x4 tile: ${k} of 16 (${value}%).`,
        high: `You guessed too high. Count the light pixels in one 4x4 tile: ${k} of 16 (${value}%).`,
      },
      lessonRef: 'm08-dithering/lessons/01-patterns.md#coverage',
    },
    provenance: { generatorId: 'dither-percentage', seed, params: { difficulty, k } },
  };
};

export const ditherGoodBad: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const w = 32, h = 12;
  const { a, b } = colours(rng);
  const variants = [
    { id: 'clean', cells: gradientCells('bayer4', w, h) },
    { id: 'noisy', cells: gradientCells('noise', w, h, rng) },
    { id: 'split', cells: gradientCells('split', w, h) },
    ...(difficulty >= 3 ? [{ id: 'mixed', cells: gradientCells('mixed', w, h, rng) }] : []),
  ];
  const opts = rng.shuffle(variants);
  return {
    id: `${ctx.source}:dither-good-bad:${seed}`,
    skill: ['dither.gradients', 'dither.when'],
    type: 'pick-correct',
    difficulty,
    prompt: 'Each strip should fade from dark to light using only two colours. Which one is **dithered cleanly**?',
    payload: { options: opts.map((o) => ({ id: o.id, image: ditherRef(o.cells, a, b) })) },
    answer: 'clean',
    hint: 'A clean dither uses one tidy pattern whose density rises steadily. Avoid random speckle, hard edges, and patterns that change style.',
    explain: {
      correct: 'The pattern is one ordered (Bayer) tile whose density rises steadily from left to right, so the tone changes smoothly and the pixels stay tidy.',
      perOption: {
        noisy: 'Random noise gives clumps and gaps, so the gradient looks dirty and the pixels seem to crawl in animation. Ordered patterns are tidier.',
        split: 'There is no dithering here: the strip jumps from dark to light in one hard edge, with no in-between tone.',
        mixed: 'The pattern changes style partway (lines, then checkerboard, then another tile). A dither should keep one pattern family so the transitions are even.',
      },
      lessonRef: 'm08-dithering/lessons/02-when-to-dither.md#gradients',
    },
    provenance: { generatorId: 'dither-good-bad', seed, params: { difficulty } },
  };
};
