import { hexToRgb, hsvToRgb, rgbToHsv, type RGB } from './colour';

/** An ordered ramp, darkest (index 0, also the outline colour) to lightest. */
export type Ramp = readonly RGB[];

export function rampFromHex(hexes: readonly string[]): Ramp {
  return hexes.map(hexToRgb);
}

export interface RampSpec {
  base: RGB;          // the mid tone
  steps: number;      // total colours, >= 2
  hueShift?: number;  // degrees from mid to each end: shadows go toward -shift, highlights toward +shift
  valueRange?: [number, number]; // HSV V of darkest and lightest
  satRange?: [number, number];   // saturation multiplier at darkest and lightest
}

/**
 * Build a ramp around a base colour. With hueShift = 0 this is a plain brightness ramp;
 * a non-zero shift gives the hue-shifted ramps taught in the colour module.
 * (Which direction counts as "warm" depends on the base hue; callers pass the sign they want.)
 */
export function buildRamp(spec: RampSpec): Ramp {
  if (spec.steps < 2) throw new Error('a ramp needs at least 2 steps');
  const [h, s, v] = rgbToHsv(spec.base);
  const [vLo, vHi] = spec.valueRange ?? [Math.max(0.12, v * 0.3), Math.min(1, v * 1.25)];
  const [sLo, sHi] = spec.satRange ?? [1, 0.85];
  const shift = spec.hueShift ?? 0;
  const out: RGB[] = [];
  for (let i = 0; i < spec.steps; i++) {
    const t = i / (spec.steps - 1);           // 0 dark … 1 light
    out.push(hsvToRgb([h + shift * (2 * t - 1), Math.min(1, s * (sLo + (sHi - sLo) * t)), vLo + (vHi - vLo) * t]));
  }
  return out;
}
