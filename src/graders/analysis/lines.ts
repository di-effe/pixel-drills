import type { PixelImage } from '../../core/registry';
import { isOpaque } from './palette';

export interface Pixel { x: number; y: number }
export interface Run {
  /** Position along the major axis where the run starts, and how many pixels it covers. */
  start: number;
  length: number;
  pixels: Pixel[];
}
export interface LineTrace {
  /** Major axis: the one the line travels furthest along. Ties go to x. */
  axis: 'x' | 'y';
  runs: Run[];
  /** False when the pixels don't form a plain 1-px line (gaps, several pixels per column, reversals). */
  ok: boolean;
  problem?: string;
  /** Pixels that explain `problem`, for the overlay. */
  problemPixels: Pixel[];
}
export interface Jaggy { run: number; reason: string; pixels: Pixel[] }

/**
 * Traces one 1-px line (every opaque pixel is part of it) into run lengths along its major axis.
 * A run is a stretch of consecutive columns (or rows) where the line stays on the same row (or column).
 * A 2:1 line gives runs 2,2,2…; a 3:1 line 3,3,3…; a 1:1 diagonal 1,1,1…; a straight line is one run.
 */
export function traceLine(img: PixelImage): LineTrace {
  const px: Pixel[] = [];
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (isOpaque(img, x, y)) px.push({ x, y });
  if (!px.length) return { axis: 'x', runs: [], ok: false, problem: 'The image has no opaque pixels.', problemPixels: [] };
  const xs = px.map((p) => p.x), ys = px.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1;
  const axis = w >= h ? 'x' : 'y';
  const major = (p: Pixel) => (axis === 'x' ? p.x : p.y), minor = (p: Pixel) => (axis === 'x' ? p.y : p.x);
  const cols = new Map<number, Pixel[]>();
  for (const p of px) cols.set(major(p), [...(cols.get(major(p)) ?? []), p]);
  const lo = Math.min(...cols.keys()), hi = Math.max(...cols.keys());
  const fail = (problem: string, problemPixels: Pixel[]): LineTrace => ({ axis, runs: [], ok: false, problem, problemPixels });

  const thick = [...cols.values()].filter((c) => c.length > 1).flat();
  if (thick.length) return fail(`Some ${axis === 'x' ? 'columns' : 'rows'} hold more than one pixel: the line is thicker than 1 px there (doubles).`, thick);
  for (let u = lo; u <= hi; u++) if (!cols.has(u)) return fail(`The line has a gap at ${axis} = ${u}.`, [...(cols.get(u - 1) ?? []), ...(cols.get(u + 1) ?? [])]);

  const runs: Run[] = [];
  for (let u = lo; u <= hi; u++) {
    const p = cols.get(u)![0]!, last = runs[runs.length - 1];
    if (last && minor(last.pixels[0]!) === minor(p)) { last.length++; last.pixels.push(p); }
    else runs.push({ start: u, length: 1, pixels: [p] });
  }
  let dir = 0;
  for (let i = 1; i < runs.length; i++) {
    const d = minor(runs[i]!.pixels[0]!) - minor(runs[i - 1]!.pixels[0]!);
    if (Math.abs(d) !== 1) return fail('The line jumps more than one pixel sideways between two runs.', [...runs[i - 1]!.pixels, ...runs[i]!.pixels]);
    if (dir && d !== dir) return fail('The line changes direction (it wobbles back). A straight line only steps one way.', [...runs[i - 1]!.pixels, ...runs[i]!.pixels]);
    dir = d;
  }
  return { axis, runs, ok: true, problemPixels: [] };
}

/** "2:1"-style label for a run list: the dominant run length n gives `n:1`; mixed lengths `n–m:1`; one run is `1:0`. */
export function ratioLabel(runs: number[]): string {
  if (runs.length <= 1) return '1:0';
  const interior = runs.length > 2 ? runs.slice(1, -1) : runs;
  const lo = Math.min(...interior), hi = Math.max(...interior);
  return lo === hi ? `${lo}:1` : `${lo}–${hi}:1`;
}

/**
 * Jaggies in a traced straight line: runs that break the rhythm. Interior runs may differ from the median
 * by at most 1 (a 2:1.5 line alternates 1,2,1,2 and is fine); a first or last run is a partial run, so it
 * may be shorter than the rest but never longer than the longest interior run. Lines with fewer than 3
 * runs have no rhythm to break.
 */
export function findJaggies(trace: LineTrace): Jaggy[] {
  const r = trace.runs;
  if (!trace.ok || r.length < 3) return [];
  const interior = r.slice(1, -1).map((x) => x.length);
  const sorted = [...interior].sort((a, b) => a - b), median = sorted[Math.floor((sorted.length - 1) / 2)]!, max = sorted[sorted.length - 1]!;
  const out: Jaggy[] = [];
  r.forEach((run, i) => {
    const end = i === 0 || i === r.length - 1;
    if (end ? run.length > max : Math.abs(run.length - median) > 1)
      out.push({ run: i, reason: `run of ${run.length} among runs of about ${median}`, pixels: run.pixels });
  });
  return out;
}

/**
 * Doubles (L-corners): an opaque pixel with an opaque neighbour on a horizontal side AND on a vertical side.
 * In a pixel-perfect 1-px line that middle pixel is the one that can be removed without breaking the line.
 */
export function findDoubles(img: PixelImage): Pixel[] {
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < img.width && y < img.height && isOpaque(img, x, y);
  const out: Pixel[] = [];
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++)
    if (at(x, y) && (at(x - 1, y) || at(x + 1, y)) && (at(x, y - 1) || at(x, y + 1))) out.push({ x, y });
  return out;
}
