import type { Rng } from '../core/rng';
import { blank, type Grid } from './clusters';

/**
 * UI drills for module M16: a 3x5 digit font, text on a stage, and a 9-slice frame.
 * Values for the text images: 0 and 1 background (two close tones for a busy backdrop), 2 text, 3 text outline.
 */
const GLYPHS: Record<string, string> = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
  '5': '111100111001111', '6': '111100111101111', '7': '111001001010010', '8': '111101111101111', '9': '111101111001111',
};
export const GLYPH_W = 3, GLYPH_H = 5;
export const randomDigits = (rng: Rng, n: number): string => Array.from({ length: n }, () => String(rng.int(0, 9))).join('');

/** Text as a Grid with 2 for ink: `gap` empty columns between glyphs, `pad` px of margin. Background cells are 0. */
export function textGrid(text: string, gap: number, pad: number): Grid {
  const w = pad * 2 + text.length * GLYPH_W + (text.length - 1) * gap, h = pad * 2 + GLYPH_H;
  const g = blank(w, h);
  [...text].forEach((ch, i) => {
    const bits = GLYPHS[ch]!;
    for (let y = 0; y < GLYPH_H; y++) for (let x = 0; x < GLYPH_W; x++) if (bits[y * GLYPH_W + x] === '1') g[pad + y]![pad + i * (GLYPH_W + gap) + x] = 2;
  });
  return g;
}

/** Paints a 1 px outline (value 3) around every ink pixel (8 neighbours), without covering ink. */
export function outlineText(g: Grid): Grid {
  const out = g.map((r) => [...r]);
  g.forEach((row, y) => row.forEach((v, x) => {
    if (v !== 2) return;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (out[y + dy]?.[x + dx] === 0) out[y + dy]![x + dx] = 3;
  }));
  return out;
}

/**
 * A square frame source of `n` px: `border` px of value 1 (dark edge), one px of value 2 (highlight) inside it, the rest value 3 (fill).
 * Used with the three ways of making a box of any size from it.
 */
export function frameSource(n: number, border: number): Grid {
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => {
    const d = Math.min(x, y, n - 1 - x, n - 1 - y);
    return d < border ? 1 : d === border ? 2 : 3;
  }));
}

/** Correct 9-slice: the four corners (`cut` px) are copied as they are; the edges repeat the source's middle row or column; the centre repeats its middle pixel. */
export function nineSlice(src: Grid, w: number, h: number, cut: number): Grid {
  const n = src.length, mid = Math.floor(n / 2);
  const pick = (v: number, size: number, total: number): number => (v < cut ? v : v >= total - cut ? size - (total - v) : mid);
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => src[pick(y, n, h)]![pick(x, n, w)]!));
}
/** Wrong: the whole source scaled to w x h (nearest neighbour): the border gets thicker along the longer side. */
export const stretchFrame = (src: Grid, w: number, h: number): Grid => {
  const n = src.length;
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => src[Math.floor((y * n) / h)]![Math.floor((x * n) / w)]!));
};
/** Wrong: the source repeated as tiles, so corners show up inside the box. */
export const tileFrame = (src: Grid, w: number, h: number): Grid => {
  const n = src.length;
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => src[y % n]![x % n]!));
};
