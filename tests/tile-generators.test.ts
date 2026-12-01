import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import { findOrphans, type Grid } from '../src/render/clusters';
import type { ImageRef } from '../src/render/image-ref';
import { largestCluster, repeatGrid, wrappedTile } from '../src/render/tiles';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const diffs = [1, 2, 3, 4, 5];
const grid = (r: ImageRef): Grid => { const p = r.params as { w: number; h: number; cells: string }; return Array.from({ length: p.h }, (_, y) => [...p.cells.slice(y * p.w, (y + 1) * p.w)].map(Number)); };
/** Wrap-around pairs of the tile that disagree about being a seam cell. */
const seamPixels = (g: Grid): number => g.flat().filter((v) => v === 2).length;

describe('wrappedTile', () => {
  it('has no orphans even when its clusters cross the edges (checked on a 3x3 repeat)', () => {
    for (let s = 1; s <= 100; s++) {
      const t = wrappedTile(createRng(s), 14, 9, 5);
      const big = repeatGrid(t, 3, 3);
      const middle = findOrphans(big).filter((p) => p.x >= 14 && p.x < 28 && p.y >= 14 && p.y < 28);
      expect(middle, `seed ${s}`).toEqual([]);
      expect(largestCluster(t)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('seam-spot', () => {
  it('the answer is exactly the seam row and column in every copy of the tile', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('seam-spot', s, diffs[s % 5]);
      const p = q.payload as ClickPixelPayload, g = grid(p.image), n = g.length / 3;
      const region = (q.answer as ClickPixelAnswer).regions[0]!;
      expect(region.length).toBe(seamPixels(g));
      for (const px of region) expect(g[px.y]![px.x]).toBe(2);
      for (const px of region) expect(px.x % n === n - 1 || px.y % n === n - 1).toBe(true);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('seam-spot', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('tile-wrap-pick', () => {
  it('exactly one option has no seam cells, and every wrong option is explained', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('tile-wrap-pick', s, diffs[s % 5]);
      const opts = (q.payload as { options: { id: string; image: ImageRef }[] }).options;
      const clean = opts.filter((o) => seamPixels(grid(o.image)) === 0);
      expect(clean.map((o) => o.id)).toEqual([q.answer]);
      for (const o of opts) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('tile-wrap-pick', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('repetition-ab', () => {
  it('the loud tile has a much larger cluster than the calm one', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('repetition-ab', s, diffs[s % 5]);
      const opts = (q.payload as { options: { id: string; image: ImageRef }[] }).options;
      const big = (o: { image: ImageRef }) => { const g = grid(o.image); const n = g.length / 3; return largestCluster(g.slice(0, n).map((r) => r.slice(0, n))); };
      const calm = opts.find((o) => o.id === 'calm')!, loud = opts.find((o) => o.id === 'loud')!;
      expect(big(loud), `seed ${s}`).toBeGreaterThanOrEqual(big(calm) + 4);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('repetition-ab', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
