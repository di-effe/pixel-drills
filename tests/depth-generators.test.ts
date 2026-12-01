import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { hexToRgb, oklabL } from '../src/render/colour';
import type { ImageRef } from '../src/render/image-ref';
import type { SceneParams } from '../src/render/scene';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const diffs = [1, 2, 3, 4, 5];
const L = (hex: string) => oklabL(hexToRgb(hex));
const scene = (r: ImageRef) => r.params as SceneParams;
type Opt = { id: string; image: ImageRef };

describe('depth-order', () => {
  it('the answer sorts layers by closeness to the sky colour, far first, and explains every item', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('depth-order', s, diffs[s % 5]);
      const items = (q.payload as { items: Opt[] }).items;
      const dist = (id: string) => { const p = scene(items.find((i) => i.id === id)!.image); return Math.abs(L(p.layers[0]!.hex) - L(p.sky)); };
      const order = q.answer as string[];
      expect(order.length).toBe(items.length);
      for (let i = 1; i < order.length; i++) expect(dist(order[i]!), `seed ${s}`).toBeGreaterThan(dist(order[i - 1]!));
      for (const it of items) expect(q.explain.perOption![it.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('depth-order', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('depth-pick-correct', () => {
  it('only the correct option gets steadily stronger from far to near; wrong ones are explained', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('depth-pick-correct', s, diffs[s % 5]);
      const opts = (q.payload as { options: Opt[] }).options;
      const rising = opts.filter((o) => { const p = scene(o.image); const d = p.layers.map((l) => Math.abs(L(l.hex) - L(p.sky))); return d[0]! < d[1]! && d[1]! < d[2]!; });
      expect(rising.map((o) => o.id), `seed ${s}`).toEqual([q.answer]);
      for (const o of opts) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('depth-pick-correct', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('contrast-separation-ab', () => {
  it('the good background is far from the figure in value and the bad one is close', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('contrast-separation-ab', s, diffs[s % 5]);
      const opts = (q.payload as { options: Opt[] }).options;
      const gap = (id: string) => { const p = scene(opts.find((o) => o.id === id)!.image); return Math.abs(L(p.layers[1]!.hex) - L(p.figure!.hex)); };
      expect(q.answer).toBe('good');
      expect(gap('good'), `seed ${s}`).toBeGreaterThanOrEqual(0.27);
      expect(gap('bad'), `seed ${s}`).toBeLessThanOrEqual(0.13);
      expect(q.explain.perOption!.bad).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('contrast-separation-ab', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
