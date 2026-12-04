import { PixelBuffer } from './buffer';
import { hexToRgb, oklabL, rgbToHex, type RGB } from './colour';

/**
 * Renderers and helpers for the M04 value drills. "Value" here is OKLab lightness L (0..1), the perceptual
 * lightness, not HSV's V: a saturated yellow and a saturated blue can share V = 1 and still differ hugely in value.
 */
export const valueOf = (hex: string): number => oklabL(hexToRgb(hex));

/** The neutral grey whose OKLab L is `l` (for the grayscale test). */
export function greyOfL(l: number): RGB {
  const lin = Math.min(1, Math.max(0, l)) ** 3;
  const s = lin <= 0.0031308 ? 12.92 * lin : 1.055 * lin ** (1 / 2.4) - 0.055;
  const c = Math.round(s * 255);
  return [c, c, c];
}
export const greyHex = (hex: string): string => rgbToHex(greyOfL(valueOf(hex)));

/** A copy of `buf` with every opaque pixel replaced by the neutral grey of the same OKLab lightness (the 'grayscale test'). */
export function greyBuffer(buf: PixelBuffer): PixelBuffer {
  const out = new PixelBuffer(buf.width, buf.height);
  for (let y = 0; y < buf.height; y++) for (let x = 0; x < buf.width; x++) {
    const { rgb, a } = buf.get(x, y);
    out.set(x, y, a === 0 ? rgb : greyOfL(oklabL(rgb)), a);
  }
  return out;
}

export const VALUE_SIZE = 32;
export const NEUTRAL_BG = '#808080';

/** `value-swatch`: one flat square of a colour on a neutral grey, so the surround does not confuse the comparison. */
export const VALUE_SWATCH = 'value-swatch';
export function renderSwatch(p: { colour: string; bg?: string }): PixelBuffer {
  const b = new PixelBuffer(VALUE_SIZE, VALUE_SIZE);
  b.fill(hexToRgb(p.bg ?? NEUTRAL_BG));
  const c = hexToRgb(p.colour);
  for (let y = 6; y < 26; y++) for (let x = 6; x < 26; x++) b.set(x, y, c);
  return b;
}

/** `value-bars`: four bars of different heights on a background. With `grey`, every colour is replaced by the grey of the same value. */
export const VALUE_BARS = 'value-bars';
export const BAR_HEIGHTS = [20, 26, 16, 23];
export function renderBars(p: { bg: string; bars: string[]; grey?: boolean }): PixelBuffer {
  const b = new PixelBuffer(VALUE_SIZE, VALUE_SIZE);
  const conv = (h: string): RGB => (p.grey ? greyOfL(valueOf(h)) : hexToRgb(h));
  b.fill(conv(p.bg));
  p.bars.forEach((hex, i) => {
    const x0 = 2 + i * 8, h = BAR_HEIGHTS[i % BAR_HEIGHTS.length]!;
    for (let y = VALUE_SIZE - 3 - h; y < VALUE_SIZE - 3; y++) for (let x = x0; x < x0 + 6; x++) b.set(x, y, conv(hex));
  });
  return b;
}

/** `value-grey-bars`: the bars scene in grey, from OKLab values directly (the options of `grayscale-match`). `bg` is a colour hex whose grey is used. */
export const VALUE_GREY_BARS = 'value-grey-bars';
export function renderGreyBars(p: { bg: string; values: number[] }): PixelBuffer {
  const b = new PixelBuffer(VALUE_SIZE, VALUE_SIZE);
  b.fill(greyOfL(valueOf(p.bg)));
  p.values.forEach((v, i) => {
    const x0 = 2 + i * 8, h = BAR_HEIGHTS[i % BAR_HEIGHTS.length]!;
    for (let y = VALUE_SIZE - 3 - h; y < VALUE_SIZE - 3; y++) for (let x = x0; x < x0 + 6; x++) b.set(x, y, greyOfL(v));
  });
  return b;
}
