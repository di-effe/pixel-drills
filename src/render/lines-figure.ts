import type { Pixel } from '../graders/analysis/lines';
import { PixelBuffer } from './buffer';
import { hexToRgb } from './colour';
import { discMask, maskPixels } from '../graders/analysis/circles';
import { quarterArcPath } from './curves';
import { cleanRuns, pixelsFromRuns } from './lines';

/**
 * `lines-figure`: a small reference picture for authored items (sized to its content, not the 32x32 drill canvas).
 * params, one of:
 *   { runs: [2,2,3…], markRun? }  a straight 1-px line with exactly these run lengths (`markRun`: index of a run to paint red)
 *   { ratio, length }             a clean line of about `length` columns: a whole-number `ratio` (string or number) gives EQUAL runs of that length;
 *                                 a ratio between whole numbers (2.5) gives the even mix of the two nearest run lengths
 *   { arc: [rx, ry] }             a smooth quarter arc, flat at the top and vertical at the bottom
 *   { disc: d, exponent? }        a filled circle of diameter d (exponent > 2 = squarer, < 2 = pointier)
 *   { pixels: [[x,y]…] }          these pixels as given
 *   { art: ["..xx", …] }          hand-drawn: x = line colour, c = fill colour, o = red mark, . = background
 * plus optional `plus`/`minus: [[x,y]…]` (add or remove pixels of the shape, e.g. a bump or a dent), `mark: [[x,y]…]` (red), `steep`/`flipX`/`flipY` (transpose, mirror), `colours: [bg, fg]`.
 */
export const LINES_FIGURE = 'lines-figure';
const FILL = '#6b78a8', RED: [number, number, number] = [255, 110, 90];
export function renderLinesFigure(p: Record<string, unknown>): PixelBuffer {
  let pixels: Pixel[] = [], marks: Pixel[] = [], fills: Pixel[] = [];
  if (Array.isArray(p.runs)) {
    const runs = (p.runs as unknown[]).map(Number);
    pixels = pixelsFromRuns(runs);
    if (p.markRun !== undefined) {
      const i = Number(p.markRun), from = runs.slice(0, i).reduce((a, b) => a + b, 0);
      marks = pixels.slice(from, from + runs[i]!);
      pixels = pixels.filter((q) => !marks.includes(q));
    }
  } else if (p.ratio !== undefined) {
    const ratio = Number(p.ratio), length = Number(p.length ?? 16);
    // A whole-number ratio is a line of EQUAL runs (3:1 = runs of 3, 3, 3...). Spreading a fixed length evenly would mix 2s and 3s
    // and contradict the caption, so only a ratio between whole numbers (2.5:1) gets the even spread of two run lengths.
    pixels = Number.isInteger(ratio) && ratio >= 1
      ? pixelsFromRuns(new Array<number>(Math.max(2, Math.round(length / ratio))).fill(ratio))
      : pixelsFromRuns(cleanRuns(length, Math.max(1, Math.round((length - 1) / ratio))));
  } else if (Array.isArray(p.arc)) pixels = quarterArcPath(Number(p.arc[0]), Number(p.arc[1]));
  else if (p.disc !== undefined) pixels = maskPixels(discMask(Number(p.disc), Number(p.exponent ?? 2)));
  else if (Array.isArray(p.pixels)) pixels = (p.pixels as [number, number][]).map(([x, y]) => ({ x, y }));
  else if (Array.isArray(p.art)) {
    (p.art as string[]).forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === 'x') pixels.push({ x, y }); else if (ch === 'c') fills.push({ x, y }); else if (ch === 'o') marks.push({ x, y });
    }));
  } else throw new Error('lines-figure: needs runs, ratio, arc, disc, pixels or art');
  if (Array.isArray(p.plus)) pixels = [...pixels, ...(p.plus as [number, number][]).map(([x, y]) => ({ x, y }))];
  if (Array.isArray(p.minus)) { const gone = new Set((p.minus as [number, number][]).map(([x, y]) => `${x},${y}`)); pixels = pixels.filter((q) => !gone.has(`${q.x},${q.y}`)); }
  marks = [...marks, ...((p.mark as [number, number][] | undefined) ?? []).map(([x, y]) => ({ x, y }))];

  // Orientation, then crop to the content plus a margin.
  const all0 = [...pixels, ...marks, ...fills];
  const t = (q: Pixel): Pixel => (p.steep ? { x: q.y, y: q.x } : q);
  const maxX = Math.max(...all0.map((q) => t(q).x)), maxY = Math.max(...all0.map((q) => t(q).y));
  const place = (q: Pixel): Pixel => { const r = t(q); return { x: p.flipX ? maxX - r.x : r.x, y: p.flipY ? maxY - r.y : r.y }; };
  const pad = 2, w = maxX + 1 + 2 * pad, h = maxY + 1 + 2 * pad;
  const [bg, fg] = (p.colours as [string, string] | undefined) ?? ['#2a2f45', '#f2d16b'];
  const buf = new PixelBuffer(w, h);
  buf.fill(hexToRgb(bg));
  for (const q of fills) { const r = place(q); buf.set(r.x + pad, r.y + pad, hexToRgb(FILL)); }
  for (const q of pixels) { const r = place(q); buf.set(r.x + pad, r.y + pad, hexToRgb(fg)); }
  for (const q of marks) { const r = place(q); buf.set(r.x + pad, r.y + pad, RED); }
  return buf;
}
