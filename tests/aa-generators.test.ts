import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import { discCells, notchPixels, withAa, withBlur, type Cells } from '../src/render/aa';
import { renderImage, type ImageRef } from '../src/render/image-ref';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const diffs = [1, 2, 3, 4, 5];
const cellsOf = (r: ImageRef): Cells => { const p = r.params as { w: number; h: number; cells: string }; return Array.from({ length: p.h }, (_, y) => [...p.cells.slice(y * p.w, (y + 1) * p.w)].map(Number)); };
const count = (c: Cells, v: number): number => c.flat().filter((x) => x === v).length;

describe('AA rendering rules', () => {
  it('clean AA fills exactly the notches; blur adds a halo and keeps the shape', () => {
    for (let d = 4; d <= 16; d++) {
      const base = discCells(d);
      const aa = withAa(base);
      expect(count(aa, 2)).toBe(notchPixels(base).length);
      expect(count(aa, 1)).toBe(count(base, 1));
      expect(count(aa, 2), `d=${d}`).toBeGreaterThan(0);
      const blur = withBlur(base);
      expect(count(blur, 3)).toBeGreaterThan(count(blur, 2));
      expect(count(withAa(base, 4), 4)).toBe(count(aa, 2));
    }
  });
});

describe('aa-pick-correct', () => {
  it('the answer is the clean AA disc; the others are none, blurred, wrong colour', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('aa-pick-correct', s, diffs[s % 5]);
      const opts = (q.payload as { options: { id: string; image: ImageRef }[] }).options;
      expect(opts.map((o) => o.id).sort()).toEqual(['blurred', 'clean', 'none', 'wrongcolour']);
      const by = Object.fromEntries(opts.map((o) => [o.id, cellsOf(o.image)]));
      expect(count(by.none!, 2) + count(by.none!, 3) + count(by.none!, 4)).toBe(0);
      expect(count(by.clean!, 2)).toBeGreaterThan(0);
      expect(count(by.blurred!, 3)).toBeGreaterThan(0);
      expect(count(by.wrongcolour!, 4)).toBeGreaterThan(0);
      expect(q.answer).toBe('clean');
      expect(Object.keys(q.explain.perOption!).sort()).toEqual(['blurred', 'none', 'wrongcolour']);
      for (const o of opts) renderImage(o.image);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('aa-pick-correct', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('aa-overdone-spot', () => {
  it('the answer matches what is drawn', () => {
    for (let s = 1; s <= 120; s++) {
      const q = make('aa-overdone-spot', s, diffs[s % 5]);
      const c = cellsOf((q.payload as { image: ImageRef }).image);
      const kind = q.answer as string;
      expect(count(c, 3) > 0).toBe(kind === 'blurred');
      expect(count(c, 4) > 0).toBe(kind === 'wrongcolour');
      expect(count(c, 2) > 0).toBe(kind === 'clean' || kind === 'blurred');
      for (const id of ['clean', 'none', 'blurred', 'wrongcolour']) if (id !== kind) expect(q.explain.perOption![id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('aa-overdone-spot', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('aa-click-missing', () => {
  it('the answer is a notch pixel that is bare while every other notch has AA', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make('aa-click-missing', s, diffs[s % 5]);
      const p = q.payload as ClickPixelPayload;
      const c = cellsOf(p.image);
      const [gone] = (q.answer as ClickPixelAnswer).regions[0]!;
      expect(c[gone!.y]![gone!.x]).toBe(0);
      // Treat AA pixels as shape-less: notches are computed on the shape alone.
      const shapeOnly = c.map((r) => r.map((v) => (v === 1 ? 1 : 0)));
      const notches = notchPixels(shapeOnly);
      expect(notches.some((n) => n.x === gone!.x && n.y === gone!.y)).toBe(true);
      expect(notches.filter((n) => c[n.y]![n.x] === 0)).toHaveLength(1);
      expect(p.labels!.keys[p.labels!.cells[gone!.y * p.labels!.w + gone!.x]!]).toBe('missing');
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('aa-click-missing', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
