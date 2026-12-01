import type { Generator } from '../core/registry';
import type { Rng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import { hsvToRgb, rgbToHex, rgbToHsv, hexToRgb } from '../render/colour';
import type { ImageRef } from '../render/image-ref';
import { COLOUR_CHIPS } from '../render/chips';
import { buildRamp } from '../render/ramp';

/**
 * Generators on colour (module M06). Conventions used by these drills (stated in the lessons too):
 *  - hue shifting: shadows move toward blue/purple (hue 270), highlights toward yellow (hue 60), along the shorter way round the wheel;
 *  - warmth: hues near orange (about 30) are warmest, hues near blue-cyan (about 210) coolest.
 * These are common conventions, not laws: the drills only use bases where the direction is unambiguous.
 */
const mod = (h: number): number => ((h % 360) + 360) % 360;
/** Signed shortest turn from a to b, in (-180, 180]. */
const turn = (a: number, b: number): number => { const d = mod(b - a); return d > 180 ? d - 360 : d; };
const chips = (colours: string[], extra: Partial<{ chipW: number; chipH: number; gap: number }> = {}): ImageRef => ({ renderer: COLOUR_CHIPS, params: { colours, ...extra } });
const hue = (hex: string): number => rgbToHsv(hexToRgb(hex))[0];

// ---- ramp-pick-best -------------------------------------------------------------------------------------------

/** Base hues where "shadows toward 270, highlights toward 60" points two clear, opposite ways (blue and yellow themselves are left out). */
const BASE_HUES = [0, 15, 30, 125, 145, 165, 185, 330, 345];
const SHIFT: Record<number, number> = { 1: 30, 2: 26, 3: 22, 4: 18, 5: 14 };
export const SHIFT_AMOUNT = SHIFT;

/** The hue shift (degrees, buildRamp convention: dark end = hue - shift) that follows the convention for this base hue. */
export const properShift = (baseHue: number, amount: number): number => (turn(baseHue, 270) >= 0 ? -amount : amount);

function ramp(baseHue: number, shift: number, sat: number, steps: number): string[] {
  const base = hsvToRgb([baseHue, sat, 0.7]);
  return buildRamp({ base, steps, hueShift: shift, valueRange: [0.22, 1], satRange: [1, 0.8] }).map(rgbToHex);
}

export const rampPickBest: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const baseHue = rng.pick(BASE_HUES) + rng.int(-4, 4);
  const sat = 0.6 + rng.next() * 0.3;
  const steps = difficulty <= 2 ? 5 : rng.int(5, 6);
  const amount = SHIFT[difficulty]!;
  const good = properShift(mod(baseHue), amount);
  const variants = [
    { id: 'shifted', shift: good },
    { id: 'flat', shift: 0 },
    { id: 'reversed', shift: -good },
    { id: 'extreme', shift: good * 2.4 },
  ];
  const order = rng.shuffle(variants);
  return {
    id: `${ctx.source}:ramp-pick-best:${seed}`,
    skill: ['colour.hue-shift', 'colour.ramps'],
    type: 'pick-correct',
    difficulty,
    prompt: 'Four ramps (dark on the left, light on the right) from the same base colour. Which one is **hue-shifted the usual way**: shadows toward blue/purple, highlights toward yellow?',
    payload: { options: order.map((v, i) => ({ id: v.id, image: chips(ramp(mod(baseHue), v.shift, sat, steps), { chipW: Math.floor(40 / steps) + 3 }) })) },
    answer: 'shifted',
    hint: 'Compare the darkest and lightest chip with the middle one. Look at the hue only: do the shadows lean cooler (blue/purple) and the highlights warmer (yellow)?',
    explain: {
      correct: `The darkest chips lean toward blue/purple and the lightest toward yellow, by a modest ${amount}° each way. Hue shifting keeps shadows cool and lively and highlights warm and bright, instead of just darker and lighter versions of one colour.`,
      perOption: {
        flat: 'This ramp keeps one hue and only changes lightness. It works, but it looks dull and "muddy" in the shadows: no hue shift at all.',
        reversed: 'This ramp is shifted the wrong way: shadows lean warm and highlights lean cool. That is possible as a style (a warm shadow world), but it is not the usual convention.',
        extreme: 'This ramp shifts so far that the ends look like different colours. A hue shift should be gentle: the ramp must still read as one material.',
      },
      lessonRef: 'm06-colour/lessons/01-ramps-and-hue-shift.md#hue-shift',
    },
    provenance: { generatorId: 'ramp-pick-best', seed, params: { difficulty, baseHue: mod(baseHue), amount, steps } },
  };
};

// ---- harmony-identify ----------------------------------------------------------------------------------------

const HARMONIES: Record<string, { label: string; offsets: number[] }> = {
  analogous: { label: 'Analogous (neighbouring hues)', offsets: [0, 28, 56] },
  complementary: { label: 'Complementary (opposite hues)', offsets: [0, 180] },
  triadic: { label: 'Triadic (three hues 120° apart)', offsets: [0, 120, 240] },
  split: { label: 'Split-complementary (a hue and the two beside its opposite)', offsets: [0, 150, 210] },
};
const harmonyIds = (difficulty: number): string[] => (difficulty <= 2 ? ['analogous', 'complementary', 'triadic'] : Object.keys(HARMONIES));

export const harmonyIdentify: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const ids = harmonyIds(difficulty);
  const answer = rng.pick(ids);
  const base = rng.int(0, 359), jitter = difficulty <= 2 ? 3 : 8;
  const cols = HARMONIES[answer]!.offsets.map((o) => rgbToHex(hsvToRgb([mod(base + o + rng.int(-jitter, jitter)), 0.6 + rng.next() * 0.3, 0.65 + rng.next() * 0.3])));
  const shown = rng.chance(0.5) ? cols : [...cols].reverse();
  const perOption: Record<string, string> = {};
  for (const id of ids) if (id !== answer) perOption[id] = `${HARMONIES[id]!.label.split(' (')[0]} means ${HARMONIES[id]!.label.split('(')[1]!.replace(')', '')}. Measure the hue gaps on the wheel: these colours are ${describe(answer)}.`;
  return {
    id: `${ctx.source}:harmony-identify:${seed}`,
    skill: ['colour.harmony'],
    type: 'spot-error',
    difficulty,
    prompt: 'Which **colour harmony** do these hues follow?',
    payload: { image: chips(shown, { chipW: 14, chipH: 28, gap: 2 }), options: ids.map((id) => ({ id, label: HARMONIES[id]!.label })) },
    answer,
    hint: 'Ignore lightness and saturation. Find the hue of each chip on the colour wheel and look at the gaps between them.',
    explain: {
      correct: `These hues are ${describe(answer)}, which is a ${HARMONIES[answer]!.label.split(' (')[0]!.toLowerCase()} harmony.`,
      perOption,
      lessonRef: 'm06-colour/lessons/02-palettes.md#harmony',
    },
    provenance: { generatorId: 'harmony-identify', seed, params: { difficulty, answer, base } },
  };
};
const describe = (id: string): string => ({
  analogous: 'neighbours on the wheel, within about 60° of each other',
  complementary: 'two hues opposite each other, about 180° apart',
  triadic: 'three hues evenly spread, about 120° apart',
  split: 'one hue plus the two that sit either side of its opposite, about 150° and 210° away',
} as Record<string, string>)[id]!;

// ---- temperature-sort ------------------------------------------------------------------------------------------

/** Warmth = closeness to orange (hue 30): 1 at orange, 0 at the opposite hue (210, a cool blue). */
export const warmth = (hex: string): number => 1 - Math.abs(turn(30, hue(hex))) / 180;
const WARM_GAP: Record<number, number> = { 1: 0.3, 2: 0.24, 3: 0.18, 4: 0.14, 5: 0.1 };

export const temperatureSort: Generator = (rng: Rng, params, ctx): QuestionInstance => {
  const difficulty = (params.difficulty as Difficulty | undefined) ?? 3;
  const seed = (params.seed as number | undefined) ?? 0;
  const n = difficulty <= 2 ? 3 : 4;
  let hues: number[] = [];
  for (let a = 0; a < 500 && !hues.length; a++) {
    const hs = Array.from({ length: n }, () => rng.int(0, 359));
    const w = hs.map((h) => 1 - Math.abs(turn(30, h)) / 180).sort((x, y) => x - y);
    if (w.every((v, i) => i === 0 || v - w[i - 1]! >= WARM_GAP[difficulty]!)) hues = hs;
  }
  if (!hues.length) throw new Error(`temperature-sort: no hue set for seed ${seed}`);
  const coolFirst = rng.chance(0.5);
  const items = hues.map((h, i) => ({ id: `h${i}`, hex: rgbToHex(hsvToRgb([h, 0.7 + rng.next() * 0.25, 0.7 + rng.next() * 0.25])) }));
  const sorted = [...items].sort((a, b) => (coolFirst ? warmth(a.hex) - warmth(b.hex) : warmth(b.hex) - warmth(a.hex)));
  const perOption: Record<string, string> = {};
  items.forEach((it) => { perOption[it.id] = `This colour (hue ${Math.round(hue(it.hex))}°) belongs at position ${sorted.indexOf(it) + 1}: the closer a hue is to orange, the warmer it feels, and the closer to blue-cyan, the cooler.`; });
  return {
    id: `${ctx.source}:temperature-sort:${seed}`,
    skill: ['colour.temperature'],
    type: 'order',
    difficulty,
    prompt: `Sort the colours from **${coolFirst ? 'coolest to warmest' : 'warmest to coolest'}**.`,
    payload: { items: items.map((it) => ({ id: it.id, image: chips([it.hex], { chipW: 28, chipH: 24 }) })), first: coolFirst ? 'coolest' : 'warmest', last: coolFirst ? 'warmest' : 'coolest' },
    answer: sorted.map((it) => it.id),
    hint: 'Think of fire and ice: orange and red-orange are the warmest, blue and cyan the coolest. Greens and purples sit in between.',
    explain: {
      correct: 'Colour temperature follows the hue wheel: warmest around orange, coolest around blue-cyan, with yellow, red, green and purple in between. Temperature is relative, so a purple can look warm next to blue and cool next to red.',
      perOption,
      lessonRef: 'm06-colour/lessons/02-palettes.md#temperature',
    },
    provenance: { generatorId: 'temperature-sort', seed, params: { difficulty, coolFirst } },
  };
};
