import type { Rng } from '../core/rng';
import { findDoubles, findJaggies, traceLine, type Pixel } from '../graders/analysis/lines';
import { PixelBuffer } from './buffer';
import { hexToRgb, hsvToRgb, rgbToHex } from './colour';

/**
 * Pixel-line builder for the line drills (module M01).
 * A line is a list of runs along its major axis; each run sits on one row (or column) and the next run
 * steps one pixel sideways. `buildLine` makes a clean line, optionally with one planted jaggy or double,
 * then mirrors/transposes it so every angle and direction shows up. The planted flaw is checked with the same
 * analysis the graders use (`findJaggies`, `findDoubles`), so a drill never blames a pixel that is fine.
 */

export const LINE_SIZE = 32;

export type Flaw = 'none' | 'long' | 'short' | 'double';

export interface BuiltLine {
  pixels: Pixel[];
  /** Run lengths of the line as drawn (flaw included). */
  runs: number[];
  /** Typical run length of the clean line (median of interior runs). */
  median: number;
  flaw: Flaw;
  /** The pixels that carry the flaw: the whole odd run, or the extra pixel of a double. */
  flawPixels: Pixel[];
  /** The same line without the flaw, in the same position: a known-good repair (used to check a fix-pixels drill is solvable). */
  clean: Pixel[];
  /** Length of the planted odd run, when flaw is long/short. */
  flawRun?: number;
}

/** Run lengths of an ideal 1-px line: `length` columns, `steps` one-pixel steps sideways. */
export function cleanRuns(length: number, steps: number): number[] {
  const runs: number[] = [];
  let prev = -1;
  for (let x = 0; x < length; x++) {
    const y = Math.round((x * steps) / Math.max(1, length - 1));
    if (y === prev) runs[runs.length - 1]!++; else runs.push(1);
    prev = y;
  }
  return runs;
}

/**
 * Run lengths of a clean line of about `length` columns with typical run `ratio`.
 * A WHOLE-NUMBER ratio (2, 3, 4...) gives equal interior runs and shorter partial runs at the two ends: a 3:1 line is 3, 3, 3...
 * (spreading a fixed length evenly would slip a stray 2 or 4 into the middle, which a learner rightly reads as a jaggy).
 * A ratio between whole numbers (1.5, 2.5) gets the even mix of the two nearest lengths.
 */
export function ratioRuns(length: number, ratio: number): number[] {
  if (Number.isInteger(ratio) && ratio >= 1) {
    const k = Math.floor(length / ratio), rem = length - k * ratio;
    if (k < 1) return [length];
    const ends = (n: number): number[] => (n > 0 ? [n] : []);
    if (rem > 0) return [...ends(Math.ceil(rem / 2)), ...new Array<number>(k).fill(ratio), ...ends(Math.floor(rem / 2))];
    if (ratio >= 2 && k >= 2) return [Math.ceil(ratio / 2), ...new Array<number>(k - 1).fill(ratio), ...ends(Math.floor(ratio / 2))]; // the line starts and stops part-way through a run
    return new Array<number>(k).fill(ratio);
  }
  if (Number.isInteger(ratio * 2)) {
    // A half ratio (1.5, 2.5, 3.5) is an exact repeating pair, such as 2, 3, 2, 3. The last run is cut to fit (a partial end run).
    const pair = [Math.floor(ratio), Math.ceil(ratio)];
    const runs: number[] = [];
    for (let total = 0, i = 0; total < length; i++) { const take = Math.min(pair[i % 2]!, length - total); runs.push(take); total += take; }
    return runs;
  }
  return cleanRuns(length, Math.max(2, Math.round((length - 1) / ratio)));
}

const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)]!;

export function pixelsFromRuns(runs: number[]): Pixel[] {
  const out: Pixel[] = [];
  let x = 0;
  runs.forEach((n, y) => { for (let k = 0; k < n; k++) out.push({ x: x + k, y }); x += n; });
  return out;
}
const toImage = (pixels: Pixel[]) => {
  const w = Math.max(...pixels.map((p) => p.x)) + 1, h = Math.max(...pixels.map((p) => p.y)) + 1;
  const buf = new PixelBuffer(w, h);
  for (const p of pixels) buf.set(p.x, p.y, [255, 255, 255]);
  return buf;
};

/**
 * `length` columns along the major axis, `ratio` = typical run length (e.g. 2, 2.5, 3).
 * Returns undefined when the flaw can't be planted so that the analysis flags exactly it (caller retries).
 */
export interface LineOptions {
  length: number;
  ratio: number;
  flaw: Flaw;
  /** Same orientation for several lines (the options of one pick-correct question); drawn from the rng when omitted. */
  layout?: Layout;
  /** Make the line `length` columns long INCLUDING the planted flaw, so no option gives itself away by its size. */
  exactLength?: boolean;
}
export interface Layout { steep: boolean; flipX: boolean; flipY: boolean }
export const randomLayout = (rng: Rng): Layout => ({ steep: rng.chance(0.5), flipX: rng.chance(0.5), flipY: rng.chance(0.5) });

export function buildLine(rng: Rng, opts: LineOptions): BuiltLine | undefined {
  const extra = opts.flaw === 'long' ? rng.int(2, 3) : opts.flaw === 'short' ? -2 : 0;
  const cleanLength = opts.exactLength ? opts.length - extra : opts.length;
  const runs = ratioRuns(cleanLength, opts.ratio);
  if (runs.length < 5) return undefined;
  const med = median(runs.slice(1, -1));
  let drawn = runs;
  let pixels = pixelsFromRuns(runs);
  let flawPixels: Pixel[] = [];
  let flawRun: number | undefined;

  if (opts.flaw === 'long' || opts.flaw === 'short') {
    const i = rng.int(1, runs.length - 2);
    const len = runs[i]! + extra;
    if (len < 1) return undefined;
    drawn = runs.map((n, k) => (k === i ? len : n));
    pixels = pixelsFromRuns(drawn);
    const found = findJaggies(traceLine(toImage(pixels)));
    if (found.length !== 1 || found[0]!.run !== i) return undefined;
    flawPixels = found[0]!.pixels; flawRun = len;
  } else if (opts.flaw === 'double') {
    // One extra pixel under the last pixel of an interior run: it touches that run and the next one (an L-corner).
    const i = rng.int(1, runs.length - 2);
    const end = pixels[runs.slice(0, i + 1).reduce((a, b) => a + b, 0) - 1]!;
    const extra = { x: end.x, y: end.y + 1 };
    pixels = [...pixels, extra];
    flawPixels = [extra];
  }

  // Random orientation: transpose (steep lines), mirror either way, then place in the canvas.
  const { steep, flipX, flipY } = opts.layout ?? randomLayout(rng);
  // A repair keeps the endpoints: same columns, same number of steps, runs spread evenly again.
  const cleanBase = pixelsFromRuns(drawn === runs ? runs : cleanRuns(drawn.reduce((a, b) => a + b, 0), drawn.length - 1));
  let cleanMoved = cleanBase.map((p) => (steep ? { x: p.y, y: p.x } : p));
  let moved = pixels.map((p) => (steep ? { x: p.y, y: p.x } : p));
  let flaws = flawPixels.map((p) => (steep ? { x: p.y, y: p.x } : p));
  const maxX = Math.max(...moved.map((p) => p.x)), maxY = Math.max(...moved.map((p) => p.y));
  const fx = (p: Pixel) => ({ x: flipX ? maxX - p.x : p.x, y: flipY ? maxY - p.y : p.y });
  moved = moved.map(fx); flaws = flaws.map(fx); cleanMoved = cleanMoved.map(fx);
  if (Math.max(maxX, maxY) + 2 > LINE_SIZE) return undefined;
  // Several options share a layout: centre them so they sit in the same place. Single lines get a random position.
  const ox = opts.layout ? Math.floor((LINE_SIZE - maxX - 1) / 2) : rng.int(1, Math.max(1, LINE_SIZE - maxX - 2));
  const oy = opts.layout ? Math.floor((LINE_SIZE - maxY - 1) / 2) : rng.int(1, Math.max(1, LINE_SIZE - maxY - 2));
  const shift = (p: Pixel) => ({ x: p.x + ox, y: p.y + oy });
  return { pixels: moved.map(shift), runs: drawn, median: med, flaw: opts.flaw, flawPixels: flaws.map(shift), clean: cleanMoved.map(shift), flawRun };
}

/** Retry `buildLine` until the flaw is plantable (bounded; throws if the parameters can never work). */
export function buildLineOrThrow(rng: Rng, opts: LineOptions): BuiltLine {
  for (let i = 0; i < 60; i++) {
    const flaw = i < 40 ? opts.flaw : opts.flaw === 'short' ? 'long' : opts.flaw;
    const l = buildLine(rng, { ...opts, flaw });
    if (l) return l;
  }
  throw new Error(`buildLine: cannot plant "${opts.flaw}" in a line of length ${opts.length}, ratio ${opts.ratio}`);
}

export function hasDoubles(pixels: Pixel[]): boolean {
  return findDoubles(toImage(pixels)).length > 0;
}

/** Stage and line colours: dark stage, bright line, random hue. */
export function lineColours(rng: Rng): { bg: string; fg: string } {
  const hue = rng.int(0, 359);
  return {
    bg: rgbToHex(hsvToRgb([hue, 0.25 + rng.next() * 0.25, 0.22 + rng.next() * 0.1])),
    fg: rgbToHex(hsvToRgb([(hue + rng.int(30, 330)) % 360, 0.35 + rng.next() * 0.4, 0.85 + rng.next() * 0.15])),
  };
}

export const LINE_PIXELS = 'line-pixels';
export interface LinePixelsParams { bg: string; fg: string; pixels: [number, number][]; size?: number }
export function renderLinePixels(p: LinePixelsParams): PixelBuffer {
  const size = p.size ?? LINE_SIZE;
  const buf = new PixelBuffer(size, size);
  buf.fill(hexToRgb(p.bg));
  const fg = hexToRgb(p.fg);
  for (const [x, y] of p.pixels) buf.set(x, y, fg);
  return buf;
}

/** A line length (columns) with room for at least ~6 runs of the typical length, so a flaw can be planted in the interior. */
export const lineLength = (rng: Rng, ratio: number, lo: number, hi: number): number =>
  rng.int(Math.min(hi, Math.max(lo, Math.ceil(ratio * 6) + 2)), hi);
