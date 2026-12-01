import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import type { Grid } from '../src/render/clusters';
import type { ImageRef } from '../src/render/image-ref';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const diffs = [1, 2, 3, 4, 5];
const grid = (r: ImageRef): Grid => { const p = r.params as { w: number; h: number; cells: string }; return Array.from({ length: p.h }, (_, y) => [...p.cells.slice(y * p.w, (y + 1) * p.w)].map(Number)); };
type Opt = { id: string; image: ImageRef };
const width = (g: Grid) => { const xs = g.flatMap((r) => r.map((v, x) => (v ? x : -1))).filter((x) => x >= 0); return Math.max(...xs) - Math.min(...xs) + 1; };

describe('proportion-identify', () => {
  it('the answer matches the head count measured on the image, and wrong options are explained', () => {
    const ranges: Record<string, [number, number]> = { chibi: [1.9, 3.2], cartoon: [3.8, 4.8], heroic: [5.2, 6.5], realistic: [6.8, 8.5] };
    for (let s = 1; s <= 100; s++) {
      const q = make('proportion-identify', s, diffs[s % 5]);
      const p = q.payload as { image: ImageRef; options: { id: string }[] };
      const g = grid(p.image);
      const head = g.findIndex((r) => r.some((v) => v === 1)); // first row where the shirt starts = head height
      const heads = g.length / head;
      const [lo, hi] = ranges[q.answer as string]!;
      expect(heads, `seed ${s}`).toBeGreaterThanOrEqual(lo);
      expect(heads, `seed ${s}`).toBeLessThanOrEqual(hi);
      for (const o of p.options) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('proportion-identify', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('silhouette-readability-ab', () => {
  it('the clear pose is wider and has a gap between the legs; the muddy pose is narrower', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('silhouette-readability-ab', s, diffs[s % 5]);
      const opts = (q.payload as { options: Opt[] }).options;
      const clear = grid(opts.find((o) => o.id === 'clear')!.image), muddy = grid(opts.find((o) => o.id === 'muddy')!.image);
      expect(width(clear), `seed ${s}`).toBeGreaterThanOrEqual(width(muddy) + 4);
      const legs = (g: Grid) => g[g.length - 1]!.join('').replace(/^0+|0+$/g, '').includes('0');
      expect(legs(clear)).toBe(true);
      expect(q.answer).toBe('clear');
      expect(q.explain.perOption!.muddy).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('silhouette-readability-ab', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('view-consistency-spot', () => {
  it('the answer is exactly the figure whose eyes differ from the rest', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('view-consistency-spot', s, diffs[s % 5]);
      const p = q.payload as ClickPixelPayload, g = grid(p.image), n = 4, size = g.length;
      const eyes = (k: number) => g.flatMap((r) => r.slice(k * size, (k + 1) * size)).filter((v) => v === 4).length;
      const counts = [0, 1, 2, 3].map(eyes);
      const region = (q.answer as ClickPixelAnswer).regions[0]!;
      const odd = Math.floor(region[0]!.x / size);
      const others = counts.filter((_, k) => k !== odd);
      expect(new Set(others).size, `seed ${s}`).toBe(1);
      expect(counts[odd], `seed ${s}`).not.toBe(others[0]);
      for (const px of region) { expect(Math.floor(px.x / size)).toBe(odd); expect(g[px.y]![px.x]).not.toBe(0); }
      expect(n).toBe(4);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('view-consistency-spot', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
