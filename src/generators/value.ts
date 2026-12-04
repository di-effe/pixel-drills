import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import { hsvToRgb, oklabL, rgbToHex } from '../render/colour';
import type { ImageRef } from '../render/image-ref';
import { LINE_PIXELS } from '../render/lines';
import { VALUE_BARS, VALUE_GREY_BARS, VALUE_SWATCH, greyHex, greyOfL, valueOf } from '../render/value';
import { OBJECT_IDS, buildSilhouette } from '../render/silhouettes';

/**
 * Generators on value (module M04); every claim is computed from OKLab lightness, so a drill never guesses:
 * - `value-extreme` (`pick-correct`): four saturated swatches; pick the darkest (or lightest). Hue is no clue.
 * - `grayscale-match` (`pick-correct`): a coloured bar scene; which grayscale version is it? Wrong options swap bars.
 * - `readability-ab` (`pick-correct`): the same silhouette on two backgrounds; one differs in value, one only in hue.
 */
const pct = (v: number) => `${Math.round(v * 100)}%`;
/** Minimum value gap (OKLab L) between candidates: big at difficulty 1, small at 5. */
const GAP: Record<number, number> = { 1: 0.16, 2: 0.12, 3: 0.08, 4: 0.055, 5: 0.035 };
/** Reference greys shown under the slider, so a guess can be compared with known values (OKLab lightness 0, 20 ... 100%). */
const GREY_LADDER = [0, 20, 40, 60, 80, 100].map((p) => ({ value: p, hex: rgbToHex(greyOfL(p / 100)) }));
const swatchRef = (colour: string): ImageRef => ({ renderer: VALUE_SWATCH, params: { colour } });
const colour = (rng: Rng, lo = 0.55, hi = 1): string => rgbToHex(hsvToRgb([rng.int(0, 359), 0.5 + rng.next() * 0.5, lo + rng.next() * (hi - lo)]));

/** A saturated colour of random hue whose OKLab value is `target` (binary search on HSV V); undefined when that hue cannot reach it. */
function colourWithValue(rng: Rng, target: number): string | undefined {
  const h = rng.int(0, 359), sat = 0.5 + rng.next() * 0.5;
  const at = (v: number) => oklabL(hsvToRgb([h, sat, v]));
  if (at(1) < target || at(0.02) > target) return undefined;
  let lo = 0.02, hi = 1;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (at(mid) < target) lo = mid; else hi = mid; }
  return rgbToHex(hsvToRgb([h, sat, hi]));
}

/** `n` saturated colours of random hue whose values are all at least `gap` apart, spread over the usable range. */
function spreadColours(rng: Rng, n: number, gap: number): string[] {
  for (let attempt = 0; attempt < 500; attempt++) {
    const slack = 0.65 - (n - 1) * gap; // spread the extra room randomly between the colours
    const offsets = Array.from({ length: n }, () => rng.next() * slack).sort((a, b) => a - b);
    const targets = offsets.map((o, i) => 0.3 + o + i * gap);
    const cols = targets.map((t) => colourWithValue(rng, t));
    if (cols.every((c): c is string => c !== undefined)) return rng.shuffle(cols);
  }
  throw new Error(`no ${n} colours with value gap ${gap}`);
}

export const valueExtreme: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const darkest = rng.chance(0.5);
  const cols = spreadColours(rng, 4, GAP[difficulty]!);
  const vals = cols.map(valueOf);
  const best = darkest ? Math.min(...vals) : Math.max(...vals);
  const order = rng.shuffle(cols.map((c, i) => ({ c, v: vals[i]! })));
  const answer = String(order.findIndex((o) => o.v === best));
  const perOption: Record<string, string> = {};
  order.forEach((o, i) => { if (o.v !== best) perOption[String(i)] = `This swatch has a value of about ${pct(o.v)}, ${darkest ? 'lighter' : 'darker'} than the answer (${pct(best)}). Brightness of the colour name is no guide: judge how light it is in grey.`; });
  return {
    id: `${ctx.source}:value-extreme:${seed}`,
    skill: ['value.scale'],
    type: 'pick-correct',
    difficulty,
    greyAid: true,
    prompt: `Which swatch has the **${darkest ? 'lowest' : 'highest'} value** (is the ${darkest ? 'darkest' : 'lightest'} when seen in grey)?`,
    payload: { options: order.map((o, i) => ({ id: String(i), image: swatchRef(o.c) })) },
    answer,
    hint: 'Ignore the hue. Squint, or imagine the picture with the colour turned off: which grey would each swatch be?',
    explain: {
      correct: `This swatch has a value of about ${pct(best)}, the ${darkest ? 'lowest' : 'highest'} of the four. Value is how light a colour looks, and it is separate from hue and saturation: yellows are light, blues and purples are dark, even when they are equally vivid.`,
      perOption,
      lessonRef: 'm04-value/lessons/01-value-basics.md#value',
    },
    provenance: { generatorId: 'value-extreme', seed, params: { difficulty, darkest } },
  };
};

const POS = ['first', 'second', 'third', 'fourth'];
/** Gaps for grayscale-match: bigger than GAP, because a wrong grey option swaps two bars and the swap must show. */
const MATCH_GAP: Record<number, number> = { 1: 0.2, 2: 0.16, 3: 0.13, 4: 0.11, 5: 0.09 };
export const grayscaleMatch: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const bars = spreadColours(rng, 4, MATCH_GAP[difficulty]!);
  const bg = colour(rng, 0.3, 0.5);
  const vals = bars.map(valueOf);
  // Options differ by which bars swap values; the correct one swaps none.
  const swaps: [number, number][] = rng.shuffle([[0, 1], [1, 2], [2, 3], [0, 2], [1, 3], [0, 3]] as [number, number][]).slice(0, 3);
  const perm = (s?: [number, number]) => { const p = [0, 1, 2, 3]; if (s) [p[s[0]], p[s[1]]] = [p[s[1]]!, p[s[0]]!]; return p; };
  const kinds = [{ s: undefined as [number, number] | undefined }, ...swaps.map((s) => ({ s }))];
  const order = rng.shuffle(kinds);
  const image = (s?: [number, number]): ImageRef => ({ renderer: VALUE_GREY_BARS, params: { bg, values: perm(s).map((i) => vals[i]!) } });
  const perOption: Record<string, string> = {};
  order.forEach((o, i) => { if (o.s) perOption[String(i)] = `In this grey version the ${POS[o.s[0]]} and ${POS[o.s[1]]} bars have swapped values. In the colour picture the ${POS[o.s[0]]} bar is ${vals[o.s[0]]! < vals[o.s[1]]! ? 'darker' : 'lighter'} than the ${POS[o.s[1]]} one.`; });
  return {
    id: `${ctx.source}:grayscale-match:${seed}`,
    skill: ['value.grayscale-test'],
    type: 'pick-correct',
    difficulty,
    greyAid: true,
    prompt: 'Here is the colour picture. Which **grayscale version** is it?',
    payload: { options: order.map((o, i) => ({ id: String(i), image: image(o.s) })), reference: { renderer: VALUE_BARS, params: { bg, bars } } },
    answer: String(order.findIndex((o) => !o.s)),
    hint: 'Compare the bars two at a time: in the colour picture, which of the pair is lighter? The right grey version keeps that order for every pair.',
    explain: {
      correct: 'Every bar keeps its place in the value order, so each bar has the grey a desaturated copy of the picture would show. Turning a picture grey (the grayscale test) shows its values without hue.',
      perOption,
      lessonRef: 'm04-value/lessons/02-contrast-and-readability.md#grayscale',
    },
    provenance: { generatorId: 'grayscale-match', seed, params: { difficulty } },
  };
};


export const readabilityAb: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const maxLow: Record<number, number> = { 1: 0.06, 2: 0.08, 3: 0.1, 4: 0.12, 5: 0.14 };
  let pair: { good: [string, string]; bad: [string, string] } | undefined;
  for (let attempt = 0; attempt < 500 && !pair; attempt++) {
    const h = rng.int(0, 359), h2 = (h + rng.int(100, 260)) % 360;
    const a = rgbToHex(hsvToRgb([h, 0.55 + rng.next() * 0.4, 0.5 + rng.next() * 0.5]));
    const b = rgbToHex(hsvToRgb([h2, 0.55 + rng.next() * 0.4, 0.5 + rng.next() * 0.5]));
    const lowGap = Math.abs(valueOf(a) - valueOf(b));
    const c = rgbToHex(hsvToRgb([h2, 0.1 + rng.next() * 0.3, rng.chance(0.5) ? 0.08 + rng.next() * 0.2 : 0.85 + rng.next() * 0.15]));
    if (lowGap <= maxLow[difficulty]! && Math.abs(valueOf(a) - valueOf(c)) >= 0.3) pair = { bad: [a, b], good: [a, c] };
  }
  if (!pair) throw new Error(`readability-ab: no colour pair for seed ${seed}`);
  const pixels = buildSilhouette(rng, rng.pick(OBJECT_IDS), 1, rng.int(-2, 2));
  const ref = (cols: [string, string]): ImageRef => ({ renderer: LINE_PIXELS, params: { bg: cols[1], fg: cols[0], pixels: pixels.map((p) => [p.x, p.y]) } });
  const goodFirst = rng.chance(0.5);
  const opts = goodFirst ? [pair.good, pair.bad] : [pair.bad, pair.good];
  const gv = Math.abs(valueOf(pair.good[0]) - valueOf(pair.good[1])), bv = Math.abs(valueOf(pair.bad[0]) - valueOf(pair.bad[1]));
  return {
    id: `${ctx.source}:readability-ab:${seed}`,
    skill: ['value.contrast', 'value.grayscale-test'],
    type: 'compare-ab',
    difficulty,
    prompt: 'The same shape on two backgrounds. Which one is **easier to read at 1×**, and why?',
    payload: {
      options: [{ id: '0', image: ref(opts[0]!) }, { id: '1', image: ref(opts[1]!) }],
      reasons: rng.shuffle([
        { id: 'value', label: 'The shape and the background differ more in value (lightness)' },
        { id: 'hue', label: 'The two hues are further apart on the colour wheel' },
        { id: 'saturation', label: 'The colours are more saturated' },
        { id: 'brightness', label: 'Both colours are brighter overall' },
      ]),
    },
    answer: { pick: goodFirst ? '0' : '1', why: 'value' },
    hint: 'Do not judge by how different the hues are. Imagine both pictures in grey: where would the shape disappear?',
    explain: {
      correct: `The shape and its background differ by ${pct(gv)} in value, so it stands out even without colour.`,
      perOption: {
        [goodFirst ? '1' : '0']: `The hues differ, but the values are only ${pct(bv)} apart. In grey the shape would nearly vanish, and in play it would shimmer or blur into the background.`,
        hue: 'Hue difference does not make a shape readable by itself: two very different hues can have the same value, and then the edge disappears in grey. Value is what carries shape at small sizes.',
        saturation: 'Saturation changes how vivid a colour is, not how light it is. A vivid shape on a vivid background of the same value still blends.',
        brightness: 'Overall brightness is not the point: what matters is the gap between the shape and its background. Two bright colours of the same value read badly.',
      },
      lessonRef: 'm04-value/lessons/02-contrast-and-readability.md#contrast',
    },
    provenance: { generatorId: 'readability-ab', seed, params: { difficulty } },
  };
};

/** `value-order` (`order`): sort saturated swatches darkest to lightest (or the reverse). Hue is no clue; the gap shrinks with difficulty. */
export const valueOrder: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const n = difficulty <= 2 ? 3 : difficulty <= 4 ? 4 : 5;
  const darkFirst = rng.chance(0.5);
  const cols = spreadColours(rng, n, GAP[difficulty]!);
  const items = cols.map((c, i) => ({ id: `s${i}`, c, v: valueOf(c) }));
  const sorted = [...items].sort((a, b) => (darkFirst ? a.v - b.v : b.v - a.v));
  const perOption: Record<string, string> = {};
  items.forEach((it) => { perOption[it.id] = `This swatch has a value of about ${pct(it.v)}, so it belongs at position ${sorted.indexOf(it) + 1} (${darkFirst ? 'darkest first' : 'lightest first'}). Judge it by its grey, not by its hue.`; });
  return {
    id: `${ctx.source}:value-order:${seed}`,
    skill: ['value.scale'],
    type: 'order',
    difficulty,
    greyAid: true,
    prompt: `Sort the swatches from **${darkFirst ? 'darkest to lightest' : 'lightest to darkest'}** in value.`,
    payload: { items: items.map((it) => ({ id: it.id, image: swatchRef(it.c) })), first: darkFirst ? 'darkest' : 'lightest', last: darkFirst ? 'lightest' : 'darkest' },
    answer: sorted.map((it) => it.id),
    hint: 'Ignore the hue. Pick the extreme one first (the darkest or lightest), then the next, as if you turned the colour off.',
    explain: {
      correct: `The values are ${sorted.map((it) => pct(it.v)).join(', ')}. Value is how light a colour looks in grey, and it is separate from hue: yellows are light and blues and purples are dark, even when equally vivid.`,
      perOption,
      lessonRef: 'm04-value/lessons/01-value-basics.md#value',
    },
    provenance: { generatorId: 'value-order', seed, params: { difficulty, darkFirst } },
  };
};

/** `slider-luminance` (`slider-estimate`): how light is this saturated colour in grey, 0-100? Tolerance shrinks with difficulty. */
export const sliderLuminance: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const tolerance = ({ 1: 20, 2: 15, 3: 12, 4: 8, 5: 6 } as Record<number, number>)[difficulty]!;
  let hex: string | undefined;
  for (let a = 0; a < 200 && !hex; a++) hex = colourWithValue(rng, 0.2 + rng.next() * 0.75);
  if (!hex) throw new Error(`slider-luminance: no colour for seed ${seed}`);
  const value = Math.round(valueOf(hex) * 100);
  return {
    id: `${ctx.source}:slider-luminance:${seed}`,
    skill: ['value.scale'],
    type: 'slider-estimate',
    difficulty,
    greyAid: true,
    prompt: 'How **light** is this colour once the hue is removed? 0% is black, 100% is white.',
    payload: { min: 0, max: 100, step: 1, unit: '%', tolerance, start: 50, image: swatchRef(hex), ladder: GREY_LADDER, grey: greyHex(hex) },
    answer: value,
    hint: 'Compare the swatch with the reference greys under the slider: which of them is it closest to once the colour is gone? Yellows and greens are lighter than blues and purples. (Show in grey redraws it for you, and counts as a hint.)',
    explain: {
      correct: `Its value (OKLab lightness) is about ${value}%. Value is separate from hue and saturation, so training your eye to read it is the core of the grayscale test.`,
      perOption: {
        low: `You guessed too dark. This colour is lighter in grey than it looks: judge by lightness, not by how strong the hue is (true value ${value}%).`,
        high: `You guessed too light. This colour is darker in grey than it looks: strong hues can hide a low value (true value ${value}%).`,
      },
      lessonRef: 'm04-value/lessons/01-value-basics.md#value',
    },
    provenance: { generatorId: 'slider-luminance', seed, params: { difficulty } },
  };
};
