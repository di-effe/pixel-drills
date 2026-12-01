import type { PixelImage } from '../../core/registry';
import { isOpaque } from './palette';
import type { Pixel } from './lines';

export interface Stretch { length: number; pixels: Pixel[] }
export interface CurveTrace {
  ok: boolean;
  problem?: string;
  problemPixels: Pixel[];
  /** Pixels in path order, from one end to the other. */
  path: Pixel[];
  /** Straight stretches (same row or same column) between diagonal steps; includes both end stretches. */
  stretches: Stretch[];
}
export interface CurveBump { stretch: number; reason: string; pixels: Pixel[] }

/**
 * Traces a pixel-perfect 1-px curve (one open 8-connected chain) and cuts it into stretches at every diagonal step.
 * Unlike `traceLine` it follows the path, so a curve may pass 45° (horizontal runs turn into vertical ones).
 * Rejects: branches, closed loops, several pieces, and L-corners (doubles), which have no diagonal step to cut at.
 */
export function traceCurve(img: PixelImage): CurveTrace {
  const px: Pixel[] = [];
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (isOpaque(img, x, y)) px.push({ x, y });
  const fail = (problem: string, problemPixels: Pixel[]): CurveTrace => ({ ok: false, problem, problemPixels, path: [], stretches: [] });
  if (!px.length) return fail('The image has no opaque pixels.', []);
  const key = (p: Pixel) => `${p.x},${p.y}`, set = new Map(px.map((p) => [key(p), p]));
  const near = (p: Pixel) => px.filter((q) => q !== p && Math.abs(q.x - p.x) <= 1 && Math.abs(q.y - p.y) <= 1);
  const doubles = px.filter((p) => near(p).some((q) => q.x === p.x) && near(p).some((q) => q.y === p.y));
  if (doubles.length) return fail('The curve has L-corners (doubles): a pixel touching its neighbours both sideways and up/down. Remove them first.', doubles);
  const branches = px.filter((p) => near(p).length > 2);
  if (branches.length) return fail('The curve branches or touches itself: every pixel should have at most two neighbours.', branches);
  const ends = px.filter((p) => near(p).length === 1);
  if (ends.length !== 2) return fail(ends.length ? 'The pixels do not form one single open curve.' : 'The pixels form a closed loop or a single dot, not an open curve.', px);
  const path: Pixel[] = [ends[0]!], seen = new Set([key(ends[0]!)]);
  for (;;) {
    const next = near(path[path.length - 1]!).find((q) => !seen.has(key(q)));
    if (!next) break;
    path.push(next); seen.add(key(next));
  }
  if (path.length !== set.size) return fail('The pixels form more than one separate piece.', px);
  const stretches: Stretch[] = [{ length: 1, pixels: [path[0]!] }];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!, b = path[i]!, cur = stretches[stretches.length - 1]!;
    if (a.x !== b.x && a.y !== b.y) stretches.push({ length: 1, pixels: [b] });
    else { cur.length++; cur.pixels.push(b); }
  }
  return { ok: true, problemPixels: [], path, stretches };
}

/**
 * Bumps in a curve's stretch lengths. A smooth arc speeds up or slows down in one direction (3-2-1-1-2-3 or
 * 1-2-4-4-2-1); every change of direction in the sequence is a turning point. A curve may have `maxTurns` of them
 * (1 fits a quarter or half circle; 0 a curve that only flattens or only steepens). The two end stretches are
 * partial and are ignored. Each stretch that reverses the trend beyond the allowance is reported.
 * Limitation (flagged in decisions): a 1-px dent in a long flat run is only seen as two turns, not as a "kink".
 */
export function findCurveBumps(trace: CurveTrace, maxTurns = 1): CurveBump[] {
  if (!trace.ok) return [];
  const mid = trace.stretches.slice(1, -1);
  const out: CurveBump[] = [];
  let trend = 0, turns = 0;
  for (let i = 1; i < mid.length; i++) {
    const d = Math.sign(mid[i]!.length - mid[i - 1]!.length);
    if (!d) continue;
    if (trend && d !== trend && ++turns > maxTurns)
      out.push({ stretch: i, reason: `stretch of ${mid[i - 1]!.length} then ${mid[i]!.length} reverses the trend again`, pixels: mid[i - 1]!.pixels.concat(mid[i]!.pixels) });
    trend = d;
  }
  return out;
}
