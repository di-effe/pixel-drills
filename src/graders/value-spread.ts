import type { Grader } from '../core/registry';
import { paletteValues } from './analysis/value';

/**
 * Spec: `{ minRange?: number, minGap?: number, neutral?: boolean }`, all optional. Judged on the drawing's palette,
 * by OKLab value (0..1): `minRange` = darkest to lightest spread at least this (global contrast); `minGap` = every
 * neighbouring pair of colours, sorted by value, is at least this far apart (distinct steps); `neutral` = every
 * colour is a grey (channels within 12 of each other), for grey-only exercises. Messages name the closest pair.
 */
export const valueSpread: Grader = (img, spec) => {
  const vals = paletteValues(img);
  if (!vals.length) return { pass: false, score: 0, messages: ['Nothing to check: the image has no drawn pixels.'] };
  const messages: string[] = [];
  let ok = true;
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  if (spec.neutral) {
    const bad = vals.filter((c) => { const n = [1, 3, 5].map((k) => parseInt(c.hex.slice(k, k + 2), 16)); return Math.max(...n) - Math.min(...n) > 12; });
    if (bad.length) { ok = false; messages.push(`Use greys only: ${bad.map((c) => c.hex).join(', ')} ${bad.length === 1 ? 'has' : 'have'} a hue.`); }
  }
  const range = vals[vals.length - 1]!.value - vals[0]!.value;
  if (spec.minRange !== undefined) {
    if (range < Number(spec.minRange)) { ok = false; messages.push(`The value range is ${pct(range)}; at least ${pct(Number(spec.minRange))} is needed. Make the darkest darker or the lightest lighter.`); }
    else messages.push(`The value range is ${pct(range)}.`);
  }
  if (spec.minGap !== undefined && vals.length > 1) {
    let worst = { gap: Infinity, a: '', b: '' };
    for (let i = 1; i < vals.length; i++) { const g = vals[i]!.value - vals[i - 1]!.value; if (g < worst.gap) worst = { gap: g, a: vals[i - 1]!.hex, b: vals[i]!.hex }; }
    if (worst.gap < Number(spec.minGap)) { ok = false; messages.push(`${worst.a} and ${worst.b} are only ${pct(worst.gap)} apart in value (at least ${pct(Number(spec.minGap))} wanted): they read as the same step. Move one of them.`); }
    else messages.push(`Every step is at least ${pct(Number(spec.minGap))} apart in value.`);
  }
  if (!messages.length) messages.push(`${vals.length} colours, value range ${pct(range)}.`);
  return { pass: ok, score: ok ? 1 : 0.5, messages };
};
