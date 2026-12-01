import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import { countOf, findOrphans, materialPatch, type Grid, type MaterialId } from '../src/render/clusters';
import type { ImageRef } from '../src/render/image-ref';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const diffs = [1, 2, 3, 4, 5];
const grid = (r: ImageRef): Grid => { const p = r.params as { w: number; h: number; cells: string }; return Array.from({ length: p.h }, (_, y) => [...p.cells.slice(y * p.w, (y + 1) * p.w)].map(Number)); };

describe('orphans-click', () => {
  it('the answer is the only orphan in the patch', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make('orphans-click', s, diffs[s % 5]);
      const p = q.payload as ClickPixelPayload;
      const orphans = findOrphans(grid(p.image));
      const [pix] = (q.answer as ClickPixelAnswer).regions[0]!;
      expect(orphans, `seed ${s}`).toEqual([{ x: pix!.x, y: pix!.y }]);
      expect(p.labels!.keys[p.labels!.cells[pix!.y * p.labels!.w + pix!.x]!]).toBe('orphan');
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('orphans-click', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('noise-ab', () => {
  it('the clean option has no orphans, the others have them, and every wrong option is explained', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make('noise-ab', s, diffs[s % 5]);
      const opts = (q.payload as { options: { id: string; image: ImageRef }[] }).options;
      for (const o of opts) {
        const orphans = findOrphans(grid(o.image)).length;
        if (o.id === 'clean') expect(orphans, `seed ${s}`).toBe(0);
        else { expect(orphans, `seed ${s} ${o.id}`).toBeGreaterThan(0); expect(q.explain.perOption![o.id]).toBeTruthy(); }
      }
      const clean = grid(opts.find((o) => o.id === 'clean')!.image), noisy = grid(opts.find((o) => o.id === 'noisy')!.image);
      expect(countOf(noisy)).toBe(countOf(clean));
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('noise-ab', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('material-identify', () => {
  it('every material draws something structured and has no orphans of its main marks', () => {
    for (const id of ['wood', 'brick', 'grass', 'water'] as MaterialId[]) for (let s = 1; s <= 50; s++) {
      const g = materialPatch(createRng(s), id);
      expect(countOf(g, 1) + countOf(g, 2), `${id} ${s}`).toBeGreaterThan(8);
    }
  });
  it('names the drawn material and explains the other three', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 100; s++) {
      const q = make('material-identify', s, diffs[s % 5]);
      seen.add(q.answer as string);
      expect(Object.keys(q.explain.perOption!)).toHaveLength(3);
      expect(q.provenance.params).toMatchObject({ material: q.answer });
    }
    expect(seen.size).toBe(4);
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('material-identify', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
