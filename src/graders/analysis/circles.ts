import type { Pixel } from './lines';

/**
 * Closed-shape analysis for the circle drills (module M02).
 * A mask is `mask[y][x]` (true = filled). `discMask` is the reference circle: a pixel is inside when its centre
 * lies inside the ideal circle. A good small circle is symmetric on both axes, so `circleReport` checks that first.
 * Note: at a few sizes more than one circle is acceptable to artists; the drills use this one as "the" clean circle.
 */
export type Mask = boolean[][];

/** Filled disc of diameter `d`; `exponent` 2 = circle, higher = squarer, lower = pointier (a deliberate flaw). */
export function discMask(d: number, exponent = 2): Mask {
  const r = d / 2;
  return Array.from({ length: d }, (_, y) => Array.from({ length: d }, (_, x) =>
    Math.abs(x + 0.5 - r) ** exponent + Math.abs(y + 0.5 - r) ** exponent <= r ** exponent));
}

export const maskPixels = (m: Mask): Pixel[] => m.flatMap((row, y) => row.flatMap((on, x) => (on ? [{ x, y }] : [])));
export const cloneMask = (m: Mask): Mask => m.map((r) => [...r]);

export interface CircleReport {
  /** Equal to its own mirror image, left-right and top-bottom. */
  symmetric: boolean;
  /** Filled pixels that differ from the reference disc of the same size. */
  diff: number;
}

export function circleReport(m: Mask): CircleReport {
  const d = m.length;
  let symmetric = true, diff = 0;
  const ref = discMask(d);
  for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) {
    if (m[y]![x] !== m[y]![d - 1 - x] || m[y]![x] !== m[d - 1 - y]![x]) symmetric = false;
    if (m[y]![x] !== ref[y]![x]) diff++;
  }
  return { symmetric, diff };
}

/** Filled cells that touch an empty cell (or the border) by an edge: the cells a bump can grow from / a dent can cut. */
export function edgeCells(m: Mask): Pixel[] {
  const d = m.length;
  return maskPixels(m).filter(({ x, y }) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !m[y + dy!]?.[x + dx!]) && d > 0);
}

/** Empty cells that touch the shape by an edge. */
export function outsideCells(m: Mask): Pixel[] {
  const out: Pixel[] = [];
  m.forEach((row, y) => row.forEach((on, x) => {
    if (!on && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => m[y + dy!]?.[x + dx!])) out.push({ x, y });
  }));
  return out;
}
