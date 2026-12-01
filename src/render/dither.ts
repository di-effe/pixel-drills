import type { Rng } from '../core/rng';
import { PixelBuffer } from './buffer';
import { hexToRgb } from './colour';

/**
 * Dither patterns for module M08. A pattern is a boolean grid: true = the light colour `b`, false = the dark colour `a`.
 * `coverage` is the share of light pixels (0..1). Ordered dithering uses a Bayer threshold matrix: a pixel is light when its
 * threshold is below coverage, so higher coverage only ever adds pixels (patterns nest).
 */
export const DITHER_ART = 'dither-art';
export interface DitherParams { w: number; h: number; cells: string; a: string; b: string }

const BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const BAYER2 = [[0, 2], [3, 1]];
export type PatternId = 'checker' | 'bayer4' | 'bayer2' | 'lines' | 'noise';

/** Is pixel (x, y) light at this coverage? `rng` is only used by `noise`. */
export function lightAt(pattern: PatternId, x: number, y: number, coverage: number, rng?: Rng): boolean {
  switch (pattern) {
    case 'checker': return (x + y) % 2 === 0;
    case 'lines': return y % 2 === 0;
    case 'bayer2': return (BAYER2[y % 2]![x % 2]! + 0.5) / 4 < coverage;
    case 'bayer4': return (BAYER4[y % 4]![x % 4]! + 0.5) / 16 < coverage;
    case 'noise': return (rng ? rng.next() : 0.5) < coverage;
  }
}

export function patternCells(pattern: PatternId, w: number, h: number, coverage: number, rng?: Rng): boolean[][] {
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => lightAt(pattern, x, y, coverage, rng)));
}

/** A horizontal gradient from dark (left) to light (right) in the given style. 'split' = no dithering: a hard edge in the middle. */
export function gradientCells(style: 'bayer4' | 'noise' | 'split' | 'mixed', w: number, h: number, rng?: Rng): boolean[][] {
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => {
    const t = (x + 0.5) / w;
    if (style === 'split') return t >= 0.5;
    if (style === 'mixed') return lightAt(t < 0.34 ? 'lines' : t < 0.67 ? 'checker' : 'bayer2', x, y, t, rng);
    return lightAt(style, x, y, t, rng);
  }));
}

export const cellsString = (c: boolean[][]): string => c.map((r) => r.map((v) => (v ? '1' : '0')).join('')).join('');

export function renderDither(p: DitherParams): PixelBuffer {
  const buf = new PixelBuffer(p.w, p.h);
  const a = hexToRgb(p.a), b = hexToRgb(p.b);
  for (let i = 0; i < p.cells.length; i++) buf.set(i % p.w, Math.floor(i / p.w), p.cells[i] === '1' ? b : a);
  return buf;
}
export const ditherRef = (c: boolean[][], a: string, b: string) => ({
  renderer: DITHER_ART,
  params: { w: c[0]!.length, h: c.length, cells: cellsString(c), a, b } satisfies DitherParams,
});
