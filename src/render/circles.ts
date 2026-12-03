import type { Rng } from '../core/rng';
import { circleReport, cloneMask, discMask, edgeCells, maskPixels, outsideCells, type Mask } from '../graders/analysis/circles';
import type { Pixel } from '../graders/analysis/lines';
import { LINE_SIZE } from './lines';

/**
 * Circle builder for the M02 drills. `buildCircle` gives the clean disc or one flawed version:
 * - `square`: corners not trimmed enough (flat sides)   - `pointy`: corners trimmed too much (diamond-ish)
 * - `bump`: one extra pixel on the edge                  - `dent`: one pixel missing from the edge
 * Every flaw is verified (`circleReport`) so a drill never blames a clean circle: shape flaws must stay symmetric but
 * differ from the clean disc by >= 3 pixels; bump/dent must break the symmetry.
 */
export type CircleFlaw = 'none' | 'square' | 'pointy' | 'bump' | 'dent';

export interface BuiltCircle {
  /** Pixels in the 32x32 drill canvas. */
  pixels: Pixel[];
  d: number;
  flaw: CircleFlaw;
  /** The planted pixel of a bump (the extra one) or dent (the missing one); empty otherwise. */
  flawPixels: Pixel[];
  /** A clean circle of the same diameter in the same place: the "fixed" picture. */
  clean: Pixel[];
}

export function buildCircle(rng: Rng, d: number, flaw: CircleFlaw, at?: { x: number; y: number }): BuiltCircle | undefined {
  let m: Mask = discMask(d);
  let flawPixels: Pixel[] = [];
  if (flaw === 'square' || flaw === 'pointy') {
    m = discMask(d, flaw === 'square' ? 3.2 : 1.55);
    const r = circleReport(m);
    if (!r.symmetric || r.diff < 3) return undefined;
  } else if (flaw === 'bump' || flaw === 'dent') {
    const cells = flaw === 'bump' ? outsideCells(m) : edgeCells(m);
    const p = rng.pick(cells);
    m = cloneMask(m);
    m[p.y]![p.x] = flaw === 'bump';
    flawPixels = [p];
    if (circleReport(m).symmetric) return undefined;
  }
  const ox = at?.x ?? Math.floor((LINE_SIZE - d) / 2), oy = at?.y ?? Math.floor((LINE_SIZE - d) / 2);
  const shift = (p: Pixel) => ({ x: p.x + ox, y: p.y + oy });
  return { pixels: maskPixels(m).map(shift), d, flaw, flawPixels: flawPixels.map(shift), clean: maskPixels(discMask(d)).map(shift) };
}

export function buildCircleOrThrow(rng: Rng, d: number, flaw: CircleFlaw, at?: { x: number; y: number }): BuiltCircle {
  for (let i = 0; i < 60; i++) { const c = buildCircle(rng, d, flaw, at); if (c) return c; }
  throw new Error(`buildCircle: cannot build "${flaw}" at diameter ${d}`);
}
