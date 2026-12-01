import { hexToRgb, oklabL, rgbToHsv } from '../../render/colour';

export interface HueShiftReport {
  /** Colours dark to light that have a usable hue (saturation >= minSat), with their hue in degrees. */
  hues: { hex: string; hue: number }[];
  /** Signed hue change between neighbouring ramp colours, shortest way round, degrees. */
  steps: number[];
  /** Net change from darkest to lightest, degrees (positive = hue angle increases toward the light). */
  total: number;
  /** True when every noticeable step turns the same way. */
  consistent: boolean;
}

const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/**
 * Does hue rotate steadily along a ramp? Colours are sorted dark to light by OKLab L. Greys (saturation below
 * `minSat`) have no meaningful hue and are skipped. Steps under `noise` degrees are ignored as "no change".
 */
export function hueShift(hexes: string[], minSat = 0.1, noise = 2): HueShiftReport {
  const sorted = [...hexes].sort((a, b) => oklabL(hexToRgb(a)) - oklabL(hexToRgb(b)));
  const hues = sorted.flatMap((hex) => {
    const [h, s] = rgbToHsv(hexToRgb(hex));
    return s >= minSat ? [{ hex, hue: h }] : [];
  });
  const steps = hues.slice(1).map((c, i) => wrap(c.hue - hues[i]!.hue));
  const real = steps.filter((d) => Math.abs(d) >= noise);
  return {
    hues, steps,
    total: steps.reduce((a, b) => a + b, 0),
    consistent: real.every((d) => Math.sign(d) === Math.sign(real[0]!)),
  };
}
