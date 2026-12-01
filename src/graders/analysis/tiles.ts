import type { PixelImage } from '../../core/registry';
import { hexAt } from './palette';
import type { Pixel } from './lines';

export interface SeamReport {
  /** Wrap-around pairs (right edge | left edge) whose colours never touch horizontally inside the tile. Each pair is [rightPixel, leftPixel]. */
  horizontal: [Pixel, Pixel][];
  /** Same for bottom edge | top edge. Each pair is [bottomPixel, topPixel]. */
  vertical: [Pixel, Pixel][];
  /** Pixels that are transparent (a tile must be fully opaque to repeat). */
  transparent: Pixel[];
}

/**
 * Seam check. Repeating a tile puts its right edge next to its left edge, and its bottom edge next to its top edge.
 * A wrap pair is fine if the two colours are equal, or if that same pair of colours already touches in that direction
 * somewhere inside the tile (so the join looks like any other join in the tile). Otherwise it is a seam break.
 */
export function tileSeams(img: PixelImage): SeamReport {
  const { width: w, height: h } = img;
  const transparent: Pixel[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!hexAt(img, x, y)) transparent.push({ x, y });
  const key = (a: string, b: string) => `${a}|${b}`;
  const inH = new Set<string>(), inV = new Set<string>();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = hexAt(img, x, y);
    const r = hexAt(img, x + 1, y), d = hexAt(img, x, y + 1);
    if (c && r) inH.add(key(c, r));
    if (c && d) inV.add(key(c, d));
  }
  const horizontal: [Pixel, Pixel][] = [], vertical: [Pixel, Pixel][] = [];
  for (let y = 0; y < h; y++) {
    const a = hexAt(img, w - 1, y), b = hexAt(img, 0, y);
    if (a && b && a !== b && !inH.has(key(a, b))) horizontal.push([{ x: w - 1, y }, { x: 0, y }]);
  }
  for (let x = 0; x < w; x++) {
    const a = hexAt(img, x, h - 1), b = hexAt(img, x, 0);
    if (a && b && a !== b && !inV.has(key(a, b))) vertical.push([{ x, y: h - 1 }, { x, y: 0 }]);
  }
  return { horizontal, vertical, transparent };
}

/** The tile repeated 3×3, for the visual seam review (CLAUDE.md §4.4). */
export function repeat3x3(img: PixelImage): PixelImage {
  const w = img.width * 3, h = img.height * 3, data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((y % img.height) * img.width + (x % img.width)) * 4;
    data.set(img.data.subarray(s, s + 4), (y * w + x) * 4);
  }
  return { width: w, height: h, data };
}
