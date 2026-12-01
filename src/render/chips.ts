import { PixelBuffer } from './buffer';
import { hexToRgb } from './colour';

/** `colour-chips`: a row of flat colour blocks on a neutral stage (ramps, harmonies, single swatches). */
export const COLOUR_CHIPS = 'colour-chips';
export interface ChipsParams { colours: string[]; chipW?: number; chipH?: number; gap?: number; bg?: string }
export function renderChips(p: ChipsParams): PixelBuffer {
  const cw = p.chipW ?? 8, ch = p.chipH ?? 24, gap = p.gap ?? 0, pad = 2;
  const n = p.colours.length;
  const buf = new PixelBuffer(pad * 2 + n * cw + (n - 1) * gap, pad * 2 + ch);
  buf.fill(hexToRgb(p.bg ?? '#808080'));
  p.colours.forEach((hex, i) => {
    const c = hexToRgb(hex);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) buf.set(pad + i * (cw + gap) + x, pad + y, c);
  });
  return buf;
}
