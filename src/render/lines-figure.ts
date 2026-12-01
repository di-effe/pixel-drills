import type { Pixel } from '../graders/analysis/lines';
import { PixelBuffer } from './buffer';
import { hexToRgb } from './colour';
import { quarterArcPath } from './curves';
import { cleanRuns, pixelsFromRuns } from './lines';

/**
 * `lines-figure`: a small reference picture for authored items (sized to its content, not the 32x32 drill canvas).
 * params, one of:
 *   { runs: [2,2,3…] }            a straight 1-px line with exactly these run lengths
 *   { ratio, length }             a clean line, typical run `ratio` (string or number), `length` columns
 *   { arc: [rx, ry] }             a smooth quarter arc, flat at the top and vertical at the bottom
 *   { pixels: [[x,y]…] }          these pixels as given
 * plus optional `mark: [[x,y]…]` (drawn in red) and `colours: [bg, fg]`.
 */
export const LINES_FIGURE = 'lines-figure';
export function renderLinesFigure(p: Record<string, unknown>): PixelBuffer {
  let pixels: Pixel[];
  if (Array.isArray(p.runs)) pixels = pixelsFromRuns((p.runs as unknown[]).map(Number));
  else if (p.ratio !== undefined) {
    const ratio = Number(p.ratio), length = Number(p.length ?? 16);
    pixels = pixelsFromRuns(cleanRuns(length, Math.max(1, Math.round((length - 1) / ratio))));
  } else if (Array.isArray(p.arc)) pixels = quarterArcPath(Number(p.arc[0]), Number(p.arc[1]));
  else if (Array.isArray(p.pixels)) pixels = (p.pixels as [number, number][]).map(([x, y]) => ({ x, y }));
  else throw new Error('lines-figure: needs runs, ratio, arc or pixels');
  const marks = ((p.mark as [number, number][] | undefined) ?? []).map(([x, y]) => ({ x, y }));
  const all = [...pixels, ...marks], pad = 2;
  const w = Math.max(...all.map((q) => q.x)) + 1 + 2 * pad, h = Math.max(...all.map((q) => q.y)) + 1 + 2 * pad;
  const [bg, fg] = (p.colours as [string, string] | undefined) ?? ['#2a2f45', '#f2d16b'];
  const buf = new PixelBuffer(w, h);
  buf.fill(hexToRgb(bg));
  for (const q of pixels) buf.set(q.x + pad, q.y + pad, hexToRgb(fg));
  for (const q of marks) buf.set(q.x + pad, q.y + pad, [255, 110, 90]);
  return buf;
}
