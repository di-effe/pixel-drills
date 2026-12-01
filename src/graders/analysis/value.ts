import type { PixelImage } from '../../core/registry';
import { hexToRgb, oklabL } from '../../render/colour';
import { extractPalette, hexAt } from './palette';

/** Perceptual value (OKLab L, 0..1) of an opaque pixel; undefined when transparent. */
export function valueAt(img: PixelImage, x: number, y: number): number | undefined {
  const hex = hexAt(img, x, y);
  return hex ? oklabL(hexToRgb(hex)) : undefined;
}

/** Palette colours with their OKLab value, darkest first. */
export function paletteValues(img: PixelImage): { hex: string; count: number; value: number }[] {
  return extractPalette(img).map((c) => ({ ...c, value: oklabL(hexToRgb(c.hex)) })).sort((a, b) => a.value - b.value);
}

/** Spread between the darkest and lightest opaque colour (0..1). A cheap "does it have value contrast" number. */
export function valueRange(img: PixelImage): number {
  const v = paletteValues(img);
  return v.length ? v[v.length - 1]!.value - v[0]!.value : 0;
}
