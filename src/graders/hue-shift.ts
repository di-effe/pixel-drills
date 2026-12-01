import type { Grader } from '../core/registry';
import { hueShift } from './analysis/hue';
import { extractPalette } from './analysis/palette';

/**
 * Spec: `{ minShift?: number }` degrees of net hue change from darkest to lightest (default 10).
 * Reads the image's palette as one ramp, so use it on a ramp swatch exercise (one ramp per image or per crop).
 * Whether shadows should go cooler or warmer is taste and context; this only checks that hue moves steadily.
 */
export const hueShiftGrader: Grader = (img, spec) => {
  const min = spec.minShift === undefined ? 10 : Number(spec.minShift);
  const r = hueShift(extractPalette(img).map((c) => c.hex));
  if (r.hues.length < 3) return { pass: false, score: 0, messages: ['Need at least 3 coloured (non-grey) ramp colours to judge a hue shift.'] };
  const ok = r.consistent && Math.abs(r.total) >= min;
  const hueList = r.hues.map((c) => `${Math.round(c.hue)}°`).join(' → ');
  return {
    pass: ok,
    score: ok ? 1 : r.consistent ? Math.min(1, Math.abs(r.total) / min) * 0.5 : 0.25,
    messages: [
      `Hue from dark to light: ${hueList} (net ${Math.round(r.total)}°).`,
      ...(ok ? [] : [r.consistent ? `The hue barely moves (${Math.round(Math.abs(r.total))}°, wanted ${min}° or more): the ramp only changes brightness.` : 'The hue zig-zags along the ramp. Let it turn one way from the darkest colour to the lightest.']),
    ],
  };
};
