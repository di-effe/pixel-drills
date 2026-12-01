import { PixelBuffer } from './buffer';
import { hexToRgb, rgbToHex } from './colour';
import { discMask, maskPixels } from '../graders/analysis/circles';

/**
 * Anti-aliasing (AA) renderer for module M07. A shape is a grid of cells: 0 background, 1 shape, 2 AA (a colour between
 * shape and background), 3 second AA ring (only in blurred, over-done AA), 4 AA in a wrong colour.
 * Manual AA rule used here: a background pixel that has shape pixels on two perpendicular sides (left/right AND up/down)
 * sits in the notch of a stair-step; filling it with the in-between colour softens that step.
 */
export const AA_ART = 'aa-art';
export interface AaParams { w: number; h: number; cells: string; bg: string; fg: string; mid: string; mid2: string; wrong: string }

export type Cells = number[][]; // [y][x]
const at = (c: Cells, x: number, y: number): number => c[y]?.[x] ?? 0;
const solid = (v: number): boolean => v === 1;

/** Filled disc of diameter d centred on a (d + 2 * pad) square grid. */
export function discCells(d: number, pad = 2): Cells {
  const n = d + 2 * pad;
  const c: Cells = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const p of maskPixels(discMask(d))) c[p.y + pad]![p.x + pad] = 1;
  return c;
}

/** Background pixels sitting in a stair-step notch: shape on a horizontal AND a vertical side. */
export function notchPixels(c: Cells): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  c.forEach((row, y) => row.forEach((v, x) => {
    if (v !== 0) return;
    const h = solid(at(c, x - 1, y)) || solid(at(c, x + 1, y)), vv = solid(at(c, x, y - 1)) || solid(at(c, x, y + 1));
    if (h && vv) out.push({ x, y });
  }));
  return out;
}

const clone = (c: Cells): Cells => c.map((r) => [...r]);
/** Clean manual AA: one in-between pixel in every notch. `kind` 2 = right colour, 4 = wrong colour. */
export function withAa(c: Cells, kind: 2 | 4 = 2): Cells {
  const out = clone(c);
  for (const p of notchPixels(c)) out[p.y]![p.x] = kind;
  return out;
}
/** Over-done AA: clean AA plus a soft halo ring around everything, so the edge looks blurred. */
export function withBlur(c: Cells): Cells {
  const out = withAa(c);
  const base = clone(out);
  base.forEach((row, y) => row.forEach((v, x) => {
    if (v !== 0) return;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(base, x + dx, y + dy) !== 0) out[y]![x] = 3;
  }));
  return out;
}

export function renderAa(p: AaParams): PixelBuffer {
  const buf = new PixelBuffer(p.w, p.h);
  const cols = [p.bg, p.fg, p.mid, p.mid2, p.wrong].map(hexToRgb);
  for (let i = 0; i < p.cells.length; i++) buf.set(i % p.w, Math.floor(i / p.w), cols[Number(p.cells[i])]!);
  return buf;
}

const mix = (a: string, b: string, t: number): string => {
  const x = hexToRgb(a), y = hexToRgb(b);
  return rgbToHex([0, 1, 2].map((i) => Math.round(x[i]! * (1 - t) + y[i]! * t)) as unknown as [number, number, number]);
};
export const aaColours = (bg: string, fg: string): Pick<AaParams, 'bg' | 'fg' | 'mid' | 'mid2'> => ({ bg, fg, mid: mix(bg, fg, 0.5), mid2: mix(bg, fg, 0.22) });

export const aaRef = (c: Cells, colours: Pick<AaParams, 'bg' | 'fg' | 'mid' | 'mid2'>, wrong: string) => ({
  renderer: AA_ART,
  params: { w: c[0]!.length, h: c.length, cells: c.flat().join(''), ...colours, wrong } satisfies AaParams,
});
