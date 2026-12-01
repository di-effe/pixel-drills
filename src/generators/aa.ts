import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import type { ClickPixelAnswer, ClickPixelPayload } from '../questions/click-pixel';
import { aaColours, aaRef, discCells, notchPixels, withAa, withBlur } from '../render/aa';
import { hexToRgb, hsvToRgb, rgbToHex, rgbToHsv } from '../render/colour';

/**
 * Anti-aliasing drills on a disc (module M07):
 *  - `aa-pick-correct` (`pick-correct`): four discs, pick the one with clean manual AA.
 *  - `aa-overdone-spot` (`spot-error`): one disc, name what is wrong (nothing / no AA / over-done / wrong colour).
 *  - `aa-click-missing` (`click-pixel`): a clean AA disc with one AA pixel left out; click where it is missing.
 */
const SIZES: Record<number, [number, number]> = { 1: [10, 14], 2: [9, 14], 3: [8, 13], 4: [8, 12], 5: [7, 12] };

function palette(rng: Rng) {
  const hue = rng.int(0, 359);
  const bg = rgbToHex(hsvToRgb([hue, 0.3, 0.2 + rng.next() * 0.1]));
  const fg = rgbToHex(hsvToRgb([(hue + rng.int(40, 320)) % 360, 0.45 + rng.next() * 0.3, 0.85 + rng.next() * 0.15]));
  // The wrong AA colour: a vivid hue far from the shape, so it looks like noise rather than a blend.
  const [h] = rgbToHsv(hexToRgb(fg));
  const wrong = rgbToHex(hsvToRgb([(h + 150) % 360, 0.85, 0.9]));
  return { ...aaColours(bg, fg), wrong };
}

export const aaPickCorrect: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const [lo, hi] = SIZES[difficulty]!;
  const base = discCells(rng.int(lo, hi));
  const { wrong, ...cols } = palette(rng);
  const variants = [
    { id: 'clean', cells: withAa(base) },
    { id: 'none', cells: base },
    { id: 'blurred', cells: withBlur(base) },
    { id: 'wrongcolour', cells: withAa(base, 4) },
  ];
  const opts = rng.shuffle(variants);
  return {
    id: `${ctx.source}:aa-pick-correct:${seed}`,
    skill: ['aa.manual'],
    type: 'pick-correct',
    difficulty,
    prompt: 'Four versions of the same disc. Which one has **clean manual anti-aliasing**?',
    payload: { options: opts.map((o) => ({ id: o.id, image: aaRef(o.cells, cols, wrong) })) },
    answer: 'clean',
    hint: 'Clean AA adds a single in-between colour only in the notches of the stair-steps. Look for the disc whose edge is softened but still crisp.',
    explain: {
      correct: 'This disc has one in-between pixel in each stair-step notch. The edge looks smoother, but there is still a sharp shape, and the extra colour sits between the shape and the background.',
      perOption: {
        none: 'This disc has no AA at all: the stair-steps are bare. That is a valid style, but it is not anti-aliased.',
        blurred: 'This disc is over-done: a soft halo surrounds the whole shape, so the edge looks blurred and the shape loses its crisp silhouette.',
        wrongcolour: 'The AA pixels use a colour that is not between the shape and the background, so they read as stray dots of another hue, not as a smoother edge.',
      },
      lessonRef: 'm07-anti-aliasing/lessons/01-manual-aa.md#manual',
    },
    provenance: { generatorId: 'aa-pick-correct', seed, params: { difficulty } },
  };
};

export const aaOverdoneSpot: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const [lo, hi] = SIZES[difficulty]!;
  const base = discCells(rng.int(lo, hi));
  const { wrong, ...cols } = palette(rng);
  const ids = ['clean', 'none', 'blurred', 'wrongcolour'];
  const answer = rng.pick(ids);
  const cells = { clean: withAa(base), none: base, blurred: withBlur(base), wrongcolour: withAa(base, 4) }[answer]!;
  const labels: Record<string, string> = { clean: 'Clean AA: nothing wrong', none: 'No AA: stair-steps left bare', blurred: 'Over-done AA: a blurry halo', wrongcolour: 'AA in the wrong colour' };
  return {
    id: `${ctx.source}:aa-overdone-spot:${seed}`,
    skill: ['aa.manual', 'aa.when-not'],
    type: 'spot-error',
    difficulty,
    prompt: 'Look at the edge of this disc. **What is its anti-aliasing like?**',
    payload: { image: aaRef(cells, cols, wrong), options: ids.map((id) => ({ id, label: labels[id]! })) },
    answer,
    hint: 'Check the in-between pixels: are there any, how many, and is their colour between the shape and the background?',
    explain: {
      correct: {
        clean: 'One in-between pixel sits in each notch of the stair-step, in a colour between shape and background. That is clean manual AA.',
        none: 'There are no in-between colours: every edge pixel is either shape or background. The stair-steps are bare.',
        blurred: 'A soft halo of in-between colours surrounds the whole shape. AA should only soften the stair-steps, not blur the silhouette.',
        wrongcolour: 'The in-between pixels use a hue that is not a mix of the shape and the background, so they look like noise.',
      }[answer]!,
      perOption: {
        clean: 'The edge has one in-between pixel per notch, in a blended colour: nothing is wrong here.',
        none: 'There are in-between pixels, so this is not a bare edge.',
        blurred: 'The in-between pixels sit only in the notches; there is no halo around the whole shape.',
        wrongcolour: 'The in-between pixels are a blend of shape and background, not a different hue.',
      },
      lessonRef: 'm07-anti-aliasing/lessons/01-manual-aa.md#overdone',
    },
    provenance: { generatorId: 'aa-overdone-spot', seed, params: { difficulty, answer } },
  };
};

export const aaClickMissing: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const [lo, hi] = SIZES[difficulty]!;
  const base = discCells(rng.int(lo, hi));
  const { wrong, ...cols } = palette(rng);
  const notches = notchPixels(base);
  const gone = rng.pick(notches);
  const cells = withAa(base);
  cells[gone.y]![gone.x] = 0;
  const n = cells.length;
  const labelCells = new Array<number>(n * n).fill(0);
  cells.forEach((row, y) => row.forEach((v, x) => { labelCells[y * n + x] = v === 1 ? 1 : v === 2 ? 2 : x === gone.x && y === gone.y ? 3 : 0; }));
  const payload: ClickPixelPayload = { image: aaRef(cells, cols, wrong), labels: { w: n, keys: ['background', 'shape', 'aa', 'missing'], cells: labelCells } };
  const answer: ClickPixelAnswer = { regions: [[gone]], tolerance: difficulty <= 2 ? 1 : 0 };
  return {
    id: `${ctx.source}:aa-click-missing:${seed}`,
    skill: ['aa.manual'],
    type: 'click-pixel',
    difficulty,
    prompt: 'This disc has clean AA except for **one notch that was left out**. Click that pixel.',
    payload,
    answer,
    hint: 'Follow the edge. Every stair-step notch has an in-between pixel but one. Look for the bare step.',
    explain: {
      correct: 'Every notch of the stair-step carries an in-between pixel except this one, so the edge has a bare step here. Filling it keeps the AA consistent all around the shape.',
      perOption: {
        background: 'That pixel is plain background and no notch: AA is not needed there.',
        shape: 'That pixel is part of the shape. Look at the background pixels in the notches of the edge.',
        aa: 'That notch already has its in-between pixel. Find the notch that does not.',
      },
      lessonRef: 'm07-anti-aliasing/lessons/01-manual-aa.md#manual',
    },
    provenance: { generatorId: 'aa-click-missing', seed, params: { difficulty } },
  };
};
