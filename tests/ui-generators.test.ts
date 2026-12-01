import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { hexToRgb, oklabL } from '../src/render/colour';
import type { Grid } from '../src/render/clusters';
import type { ImageRef } from '../src/render/image-ref';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const diffs = [1, 2, 3, 4, 5];
type P = { w: number; h: number; cells: string; colours: string[] };
const prm = (r: ImageRef) => r.params as P;
const grid = (r: ImageRef): Grid => { const p = prm(r); return Array.from({ length: p.h }, (_, y) => [...p.cells.slice(y * p.w, (y + 1) * p.w)].map(Number)); };
type Opt = { id: string; image: ImageRef };
const opts = (q: { payload: unknown }) => (q.payload as { options: Opt[] }).options;
const L = (c: string) => oklabL(hexToRgb(c));

describe('font-legibility-ab', () => {
  it('the bad option has touching glyphs or a small text/backdrop value gap; the clean one has neither', () => {
    for (let s = 1; s <= 100; s++) {
      const q = generators.get('font-legibility-ab')(createRng(s), { seed: s, difficulty: diffs[s % 5] }, { source: 'test' });
      const [c, b] = [opts(q).find((o) => o.id === 'clean')!, opts(q).find((o) => o.id === 'bad')!];
      const gap = (o: Opt) => Math.abs(L(prm(o.image).colours[1]!) - L(prm(o.image).colours[0]!));
      const tight = prm(b.image).w < prm(c.image).w;
      expect(tight || gap(b) < gap(c) - 0.15, `seed ${s}`).toBe(true);
      expect(gap(c)).toBeGreaterThan(0.3);
      expect(q.answer).toBe('clean');
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('font-legibility-ab', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('nine-slice-spot', () => {
  const run = (g: Grid, y: number, from: 'left' | 'top') => { // length of the edge-colour run (value 1) from the left (row y) or the top (column y)
    let n = 0;
    while ((from === 'left' ? g[y]?.[n] : g[n]?.[y]) === 1) n++;
    return n;
  };
  it('only the 9-slice has equal border thickness on all sides; others are explained', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('nine-slice-spot', s, diffs[s % 5]);
      const even = opts(q).filter((o) => { const g = grid(o.image); const mid = Math.floor(g.length / 2), left = run(g, mid, 'left'); return left === run(g, Math.floor(g[0]!.length / 2), 'top') && g[mid]!.filter((v) => v === 1).length === 2 * left; });
      expect(even.map((o) => o.id), `seed ${s}`).toEqual([q.answer]);
      for (const o of opts(q)) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('nine-slice-spot', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('hud-contrast-ab', () => {
  it('both versions share the digits and the backdrop; only the outlined one has outline cells', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('hud-contrast-ab', s, diffs[s % 5]);
      const o = grid(opts(q).find((x) => x.id === 'outlined')!.image), p = grid(opts(q).find((x) => x.id === 'plain')!.image);
      expect(p.flat().filter((v) => v === 3).length).toBe(0);
      expect(o.flat().filter((v) => v === 3).length).toBeGreaterThan(10);
      expect(o.flat().filter((v) => v === 2)).toEqual(p.flat().filter((v) => v === 2));
      expect(q.answer).toBe('outlined');
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('hud-contrast-ab', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
