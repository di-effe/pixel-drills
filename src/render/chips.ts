import { PixelBuffer } from './buffer';
import { hexToRgb } from './colour';
import { greyHex } from './value';

/** `colour-chips`: a row of flat colour blocks on a neutral stage (ramps, harmonies, single swatches). */
export const COLOUR_CHIPS = 'colour-chips';
export interface ChipsParams { colours: string[]; chipW?: number; chipH?: number; gap?: number; bg?: string; grey?: boolean; greyBelow?: boolean }
export function renderChips(p: ChipsParams): PixelBuffer {
  const cw = p.chipW ?? 8, ch = p.chipH ?? 24, gap = p.gap ?? 0, pad = 2;
  const n = p.colours.length;
  // `grey`: every chip shown as its grey (same OKLab lightness). `greyBelow`: a second row with the greys, directly under each colour (a match).
  const rows = p.greyBelow ? [false, true] : [!!p.grey];
  const buf = new PixelBuffer(pad * 2 + n * cw + (n - 1) * gap, pad * 2 + rows.length * ch + (rows.length - 1) * gap);
  buf.fill(hexToRgb(p.bg ?? '#808080'));
  rows.forEach((g, r) => p.colours.forEach((hex, i) => {
    const c = hexToRgb(g ? greyHex(hex) : hex);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) buf.set(pad + i * (cw + gap) + x, pad + r * (ch + gap) + y, c);
  }));
  return buf;
}
