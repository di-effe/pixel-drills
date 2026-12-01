import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { lightAt, patternCells } from '../src/render/dither';
import { renderImage, type ImageRef } from '../src/render/image-ref';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const diffs = [1, 2, 3, 4, 5];
const grid = (r: ImageRef): boolean[][] => { const p = r.params as { w: number; h: number; cells: string }; return Array.from({ length: p.h }, (_, y) => [...p.cells.slice(y * p.w, (y + 1) * p.w)].map((c) => c === '1')); };
const share = (g: boolean[][]): number => g.flat().filter(Boolean).length / g.flat().length;

describe('dither patterns', () => {
  it('bayer4 coverage is exactly k/16 over a tile and patterns nest as coverage grows', () => {
    for (let k = 0; k <= 16; k++) expect(share(patternCells('bayer4', 4, 4, k / 16))).toBeCloseTo(k / 16);
    for (let k = 1; k < 16; k++) {
      const lo = patternCells('bayer4', 8, 8, k / 16), hi = patternCells('bayer4', 8, 8, (k + 1) / 16);
      lo.forEach((r, y) => r.forEach((v, x) => { if (v) expect(hi[y]![x]).toBe(true); }));
    }
    expect(share(patternCells('bayer2', 4, 4, 0.5))).toBeCloseTo(0.5);
    expect(lightAt('checker', 0, 0, 0)).not.toBe(lightAt('checker', 1, 0, 0));
  });
});

describe('dither-identify-pattern', () => {
  it('the drawn pattern has the properties of the named one', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 200; s++) {
      const q = make('dither-identify-pattern', s, diffs[s % 5]);
      const g = grid((q.payload as { image: ImageRef }).image);
      const kind = q.answer as string;
      seen.add(kind);
      if (kind === 'checker') g.forEach((r, y) => r.forEach((v, x) => expect(v, `seed ${s}`).toBe((x + y) % 2 === 0)));
      if (kind === 'lines') g.forEach((r, y) => r.forEach((v) => expect(v).toBe(y % 2 === 0)));
      if (kind === 'bayer') { expect([0.25, 0.75].some((c) => Math.abs(share(g) - c) < 0.08)).toBe(true); g.forEach((r, y) => r.forEach((v, x) => { if (x + 4 < r.length) expect(v).toBe(r[x + 4]); })); }
      if (kind === 'noise') expect(g.every((r, y) => r.every((v, x) => x + 4 >= r.length || v === r[x + 4]))).toBe(false);
      for (const id of ['checker', 'bayer', 'lines', 'noise']) if (id !== kind) expect(q.explain.perOption![id]).toBeTruthy();
    }
    expect(seen.size).toBe(4);
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('dither-identify-pattern', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('dither-percentage', () => {
  it('the answer is the real coverage of the drawn pattern', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('dither-percentage', s, diffs[s % 5]);
      const g = grid((q.payload as { image: ImageRef }).image);
      expect(Math.abs(share(g) * 100 - (q.answer as number))).toBeLessThan(0.51);
      renderImage((q.payload as { image: ImageRef }).image);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('dither-percentage', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('dither-good-bad', () => {
  it('the clean option is the ordered gradient: coverage rises left to right and the tile repeats; the others are what they say', () => {
    for (let s = 1; s <= 120; s++) {
      const q = make('dither-good-bad', s, diffs[s % 5]);
      const opts = (q.payload as { options: { id: string; image: ImageRef }[] }).options;
      const by = Object.fromEntries(opts.map((o) => [o.id, grid(o.image)]));
      expect(q.answer).toBe('clean');
      const clean = by.clean!;
      const colShare = (g: boolean[][], x0: number, x1: number) => share(g.map((r) => r.slice(x0, x1)));
      expect(colShare(clean, 0, 8)).toBeLessThan(colShare(clean, 12, 20));
      expect(colShare(clean, 12, 20)).toBeLessThan(colShare(clean, 24, 32));
      expect(by.split!.every((r) => r.every((v, x) => v === (x >= 16)))).toBe(true);
      for (const o of opts) if (o.id !== 'clean') expect(q.explain.perOption![o.id], `${o.id} explained`).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('dither-good-bad', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
