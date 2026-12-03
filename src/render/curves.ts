import type { Rng } from '../core/rng';
import { findCurveBumps, traceCurve } from '../graders/analysis/curves';
import type { Pixel } from '../graders/analysis/lines';
import { PixelBuffer } from './buffer';
import { LINE_SIZE } from './lines';

/**
 * Arc builder for the curve drills (module M01). A quarter ellipse is sampled finely, rounded to pixels and made
 * pixel-perfect (no doubles). A planted bump moves one pixel sideways; the result is accepted only if the same
 * analysis the `curve-monotonic` grader uses (`traceCurve`, `findCurveBumps`) agrees, so a drill never blames a smooth curve.
 */

export interface BuiltCurve {
  pixels: Pixel[];
  /** Empty for a clean curve; otherwise the pixels of the stretches where the trend reverses. */
  bumpPixels: Pixel[];
  /** The same curve without the bump (equal to `pixels` for a clean curve), placed the same way: the "fixed" picture. */
  clean: Pixel[];
}

const key = (p: Pixel) => `${p.x},${p.y}`;
const adjacent = (a: Pixel, b: Pixel) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
const orth = (a: Pixel, b: Pixel) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

/** Remove the middle pixel of every L-corner (the double) along an ordered path. */
function pixelPerfect(path: Pixel[]): Pixel[] {
  const out = [...path];
  for (let i = 1; i < out.length - 1; ) {
    if (orth(out[i - 1]!, out[i]!) && orth(out[i]!, out[i + 1]!) && adjacent(out[i - 1]!, out[i + 1]!) && out[i - 1]!.x !== out[i + 1]!.x && out[i - 1]!.y !== out[i + 1]!.y) out.splice(i, 1);
    else i++;
  }
  return out;
}

/** Ideal quarter arc, flat at the start and vertical at the end, `rx` wide and `ry` tall (pixels). */
export function quarterArcPath(rx: number, ry: number): Pixel[] {
  const path: Pixel[] = [];
  const steps = 4 * (rx + ry);
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * (Math.PI / 2);
    const p = { x: Math.round(rx * Math.sin(t)), y: Math.round(ry * (1 - Math.cos(t))) };
    if (!path.length || key(path[path.length - 1]!) !== key(p)) path.push(p);
  }
  return pixelPerfect(path);
}

const asImage = (pixels: Pixel[]) => {
  const b = new PixelBuffer(Math.max(...pixels.map((p) => p.x)) + 1, Math.max(...pixels.map((p) => p.y)) + 1);
  for (const p of pixels) b.set(p.x, p.y, [255, 255, 255]);
  return b;
};

/** A clean arc has one smooth change of run lengths: `findCurveBumps` finds nothing. */
const isSmooth = (path: Pixel[]): boolean => { const t = traceCurve(asImage(path)); return t.ok && findCurveBumps(t, 1).length === 0; };

export interface CurveOptions { rx: number; ry: number; bump: boolean; flipX: boolean; flipY: boolean; steep: boolean;
  /** Centre in the canvas (the options of one pick question) instead of a random position. */
  centre?: boolean }
export const randomCurveOptions = (rng: Rng, lo: number, hi: number, bump: boolean): CurveOptions =>
  ({ rx: rng.int(lo, hi), ry: rng.int(lo, hi), bump, flipX: rng.chance(0.5), flipY: rng.chance(0.5), steep: rng.chance(0.5) });

/** Undefined when the arc isn't usable (not smooth when clean, or no accepted bump when asked for one); the caller retries. */
export function buildCurve(rng: Rng, o: CurveOptions): BuiltCurve | undefined {
  let path = quarterArcPath(o.rx, o.ry);
  if (path.length < 10 || !isSmooth(path)) return undefined;
  const cleanPath = path;
  if (o.bump) {
    let found: Pixel[] | undefined;
    for (let tries = 0; tries < 60 && !found; tries++) {
      const i = rng.int(3, path.length - 4);
      const [dx, dy] = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]] as const);
      const moved = { x: path[i]!.x + dx, y: path[i]!.y + dy };
      if (path.some((q, k) => k !== i && key(q) === key(moved)) || !adjacent(path[i - 1]!, moved) || !adjacent(path[i + 1]!, moved)) continue;
      const cand = pixelPerfect(path.map((p, k) => (k === i ? moved : p)));
      const t = traceCurve(asImage(cand.map((p) => ({ x: p.x + 1, y: p.y + 1 }))));
      if (!t.ok) continue;
      const bumps = findCurveBumps(t, 1);
      if (bumps.length) found = cand;
    }
    if (!found) return undefined;
    path = found;
  }
  // Orientation, then the canvas position (the clean path goes through the same steps, so the two line up).
  const turn = (ps: Pixel[]) => ps.map((p) => (o.steep ? { x: p.y, y: p.x } : p));
  const all = turn([...path, ...cleanPath]);
  const maxX = Math.max(...all.map((p) => p.x)), maxY = Math.max(...all.map((p) => p.y));
  if (Math.max(maxX, maxY) + 2 > LINE_SIZE) return undefined;
  const ox = o.centre ? Math.floor((LINE_SIZE - maxX - 1) / 2) : rng.int(1, LINE_SIZE - maxX - 2);
  const oy = o.centre ? Math.floor((LINE_SIZE - maxY - 1) / 2) : rng.int(1, LINE_SIZE - maxY - 2);
  const place = (ps: Pixel[]) => turn(ps).map((p) => ({ x: (o.flipX ? maxX - p.x : p.x) + ox, y: (o.flipY ? maxY - p.y : p.y) + oy }));
  const pts = place(path), clean = place(cleanPath);
  const bumpPixels = o.bump ? findCurveBumps(traceCurve(asImage(pts)), 1).flatMap((b) => b.pixels) : [];
  return { pixels: pts, bumpPixels, clean };
}

export function buildCurveOrThrow(rng: Rng, o: () => CurveOptions): BuiltCurve {
  for (let i = 0; i < 80; i++) { const c = buildCurve(rng, o()); if (c) return c; }
  throw new Error('buildCurve: no usable curve found');
}
