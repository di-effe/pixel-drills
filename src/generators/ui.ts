import type { Generator } from '../core/registry';
import type { Difficulty, QuestionInstance } from '../core/types';
import { clusterRef } from '../render/clusters';
import { hexToRgb, hsvToRgb, oklabL, rgbToHex } from '../render/colour';
import { colourWithL } from '../render/scene';
import { frameSource, nineSlice, outlineText, randomDigits, stretchFrame, textGrid, tileFrame } from '../render/ui';

/**
 * UI drills (module M16):
 *  - `font-legibility-ab` (`pick-correct`): the same digits twice; one has glyphs touching or text too close in value to its backdrop.
 *  - `nine-slice-spot` (`pick-correct`): one frame source made into a larger box three ways; only the 9-slice keeps the border even.
 *  - `hud-contrast-ab` (`pick-correct`): HUD digits over a busy backdrop, with and without a 1 px outline.
 */
const LESSON = 'm16-ui/lessons/01-text.md';
const hex = (h: number, s: number, v: number): string => rgbToHex(hsvToRgb([((h % 360) + 360) % 360, s, v]));
const L = (c: string): number => oklabL(hexToRgb(c));

/** Value gap (OKLab L) between text and backdrop in the version that fails: tiny at difficulty 1, nearly legible at 5. */
const BAD_GAP: Record<number, number> = { 1: 0.04, 2: 0.07, 3: 0.1, 4: 0.13, 5: 0.16 };

export const fontLegibilityAb: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const text = randomDigits(rng, 4), hue = rng.int(0, 359), fault = rng.chance(0.5) ? 'tight' : 'dim';
  const bgL = 0.25 + rng.next() * 0.15, bg = colourWithL(hue, 0.3, bgL) ?? hex(hue, 0.3, 0.2);
  const good = colourWithL((hue + 40) % 360, 0.2, bgL + 0.5) ?? '#ffffff';
  const dim = colourWithL((hue + 40) % 360, 0.2, bgL + BAD_GAP[difficulty]!) ?? '#555555';
  const mk = (gap: number, ink: string) => clusterRef(textGrid(text, gap, 2).map((r) => r.map((v) => (v === 2 ? 1 : 0))), [bg, ink]);
  const opts = rng.shuffle([{ id: 'clean', image: mk(1, good) }, { id: 'bad', image: fault === 'tight' ? mk(0, good) : mk(1, dim) }]);
  return {
    id: `${ctx.source}:font-legibility-ab:${seed}`,
    skill: ['ui.fonts', 'ui.readability'],
    type: 'pick-correct',
    difficulty,
    prompt: `Both pictures show the number **${text}** in a 3x5 pixel font. Which is **easier to read**?`,
    payload: { options: opts.map((o) => ({ id: o.id, image: o.image })) },
    answer: 'clean',
    hint: 'Look at the gap between the digits and at the difference between the text and its background.',
    explain: {
      correct: 'The digits are separated by a one-pixel gap and the text is much lighter than its backdrop. A pixel font needs both: space so that glyphs do not merge, and a strong value gap so that the text stands out.',
      perOption: {
        bad: fault === 'tight'
          ? 'The digits touch each other, so neighbouring glyphs merge into blobs. At 3x5 you need at least a one-pixel gap between glyphs.'
          : `The text is only about ${Math.round(Math.abs(L(dim) - bgL) * 100)}% different in value from its backdrop, so it fades into it. Text needs a large value contrast, not only a different hue.`,
      },
      lessonRef: `${LESSON}#fonts`,
    },
    provenance: { generatorId: 'font-legibility-ab', seed, params: { difficulty, text, fault } },
  };
};

export const nineSliceSpot: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const border = rng.int(1, 2), n = rng.pick([12, 14, 16]), cut = border + 2;
  const src = frameSource(n, border);
  const w = rng.int(34, 44), h = rng.int(18, 26);
  const hue = rng.int(0, 359);
  const cols = [hex(hue + 180, 0.1, 0.8), hex(hue, 0.5, 0.2), hex(hue, 0.3, 0.9), hex(hue, 0.4, 0.55 + rng.int(0, 10) / 100)];
  const opts = rng.shuffle([
    { id: 'slice', g: nineSlice(src, w, h, cut) },
    { id: 'stretched', g: stretchFrame(src, w, h) },
    { id: 'tiled', g: tileFrame(src, w, h) },
  ]);
  return {
    id: `${ctx.source}:nine-slice-spot:${seed}`,
    skill: ['ui.frames'],
    type: 'pick-correct',
    difficulty,
    prompt: `A ${n}x${n} frame is made into a ${w}x${h} box in three ways. Which one is a correct **9-slice**: even borders, with no distortion?`,
    payload: { options: opts.map((o) => ({ id: o.id, image: clusterRef(o.g, cols) })) },
    answer: 'slice',
    hint: 'Compare the border thickness on the long sides with the short sides, and look for corners appearing in the middle of an edge.',
    explain: {
      correct: 'The four corners are copied unchanged and only the middle of each edge and the centre are repeated. The border has the same thickness on every side, whatever the size of the box.',
      perOption: {
        stretched: 'The whole frame was scaled, so the border is thicker on the long sides than on the short sides, and the pixels are no longer square. Scaling by a non-integer factor breaks pixel art.',
        tiled: 'The frame was repeated as tiles, so corners and edges appear in the middle of the box. A 9-slice repeats only the middle of the edges, never the corners.',
      },
      lessonRef: 'm16-ui/lessons/02-frames.md#nine-slice',
    },
    provenance: { generatorId: 'nine-slice-spot', seed, params: { difficulty, border, n, w, h } },
  };
};

export const hudContrastAb: Generator = (rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const text = randomDigits(rng, 4), hue = rng.int(0, 359);
  const base = textGrid(text, 1, 3), ring = outlineText(base);
  const noise = base.map((r) => r.map(() => (rng.chance(0.45) ? 1 : 0))); // the same backdrop in both versions
  const lightL = 0.7 + rng.next() * 0.1;
  const tone = (l: number) => colourWithL(hue, 0.3, l) ?? hex(hue, 0.3, l);
  // The backdrop's two tones are a little apart; the ink sits near the lighter one. Harder: ink closer to the backdrop.
  const cols = [tone(lightL - 0.12), tone(lightL), tone(lightL + 0.22 - difficulty * 0.02), hex(hue, 0.5, 0.1)];
  const plain = base.map((r, y) => r.map((v, x) => (v === 2 ? 2 : noise[y]![x]!)));
  const outlined = base.map((r, y) => r.map((v, x) => (v === 2 ? 2 : ring[y]![x] === 3 ? 3 : noise[y]![x]!)));
  const opts = rng.shuffle([{ id: 'outlined', g: outlined }, { id: 'plain', g: plain }]);
  return {
    id: `${ctx.source}:hud-contrast-ab:${seed}`,
    skill: ['ui.readability'],
    type: 'pick-correct',
    difficulty,
    prompt: `Both pictures show a HUD number (**${text}**) over a busy background. Which is **easier to read**?`,
    payload: { options: opts.map((o) => ({ id: o.id, image: clusterRef(o.g, cols) })) },
    answer: 'outlined',
    hint: 'Which version separates the digits from the noise behind them?',
    explain: {
      correct: 'A dark one-pixel outline around the digits cuts them out of the busy background, so the shape stays clear wherever the camera goes. HUD text sits over changing gameplay and needs its own contrast.',
      perOption: { plain: 'The digits share their tone with parts of the backdrop, so some strokes disappear into the noise. Text over gameplay needs an outline, a shadow or a panel behind it.' },
      lessonRef: `${LESSON}#hud`,
    },
    provenance: { generatorId: 'hud-contrast-ab', seed, params: { difficulty, text } },
  };
};
