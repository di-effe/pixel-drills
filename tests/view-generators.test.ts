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
const kind = (g: Grid): string => {
  const vals = [...new Set(g.flat().filter((v) => v))].sort().join('');
  return ({ '24': 'side', '1': 'top-down', '12': 'three-quarter', '123': 'isometric' } as Record<string, string>)[vals] ?? 'unknown';
};
type Opt = { id: string; image: ImageRef };

describe('view-identify', () => {
  it('the answer is the view whose faces show in the image, and wrong options are explained', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('view-identify', s, diffs[s % 5]);
      const p = q.payload as { image: ImageRef; options: { id: string }[] };
      expect(kind(grid(p.image)), `seed ${s}`).toBe(q.answer);
      for (const o of p.options) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('view-identify', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('iso-line-pick', () => {
  const runs = (g: Grid) => g.map((r) => r.filter((v) => v).length).filter((n) => n > 0);
  it('only the correct option has every row exactly 2 pixels long', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('iso-line-pick', s, diffs[s % 5]);
      const opts = (q.payload as { options: Opt[] }).options;
      const clean = opts.filter((o) => runs(grid(o.image)).every((n) => n === 2));
      expect(clean.map((o) => o.id), `seed ${s}`).toEqual([q.answer]);
      for (const o of opts) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('iso-line-pick', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('view-mix-spot', () => {
  it('the answer is exactly the crate whose view differs from the rest', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('view-mix-spot', s, diffs[s % 5]);
      const g = grid((q.payload as ClickPixelPayload).image), size = g.length;
      const region = (q.answer as ClickPixelAnswer).regions[0]!, odd = Math.floor(region[0]!.x / size);
      const kinds = [0, 1, 2, 3].map((k) => kind(g.map((r) => r.slice(k * size, (k + 1) * size))));
      const others = kinds.filter((_, k) => k !== odd);
      expect(new Set(others).size, `seed ${s}`).toBe(1);
      expect(kinds[odd]).not.toBe(others[0]);
      for (const px of region) expect(g[px.y]![px.x]).not.toBe(0);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('view-mix-spot', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
