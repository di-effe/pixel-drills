import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { findCurveBumps, traceCurve } from '../src/graders/analysis/curves';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import { PixelBuffer } from '../src/render/buffer';
import { renderImage, type ImageRef } from '../src/render/image-ref';

const make = (id: string, seed: number, difficulty = 3) =>
  generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const curveOnly = (ref: ImageRef): PixelBuffer => {
  const b = new PixelBuffer(32, 32);
  for (const [x, y] of (ref.params as { pixels: [number, number][] }).pixels) b.set(x, y, [255, 255, 255]);
  return b;
};
const bumps = (ref: ImageRef) => { const t = traceCurve(curveOnly(ref)); expect(t.ok).toBe(true); return findCurveBumps(t, 1); };

describe('curve-monotonic', () => {
  it('is deterministic for a fixed seed', () => expect(make('curve-monotonic', 3)).toEqual(make('curve-monotonic', 3)));
  it('exactly one option is smooth by the grader analysis; every other option is explained', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('curve-monotonic', s, 1 + (s % 5));
      const opts = (q.payload as { options: { id: string; image: ImageRef }[] }).options;
      expect(opts).toHaveLength(4);
      expect(opts.filter((o) => bumps(o.image).length === 0).map((o) => o.id), `seed ${s}`).toEqual([q.answer]);
      for (const o of opts) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('curve-monotonic', s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('curve-click-bump', () => {
  it('the answer region is exactly what findCurveBumps reports', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('curve-click-bump', s, 1 + (s % 5));
      const found = bumps((q.payload as ClickPixelPayload).image);
      expect(found.length, `seed ${s}`).toBeGreaterThan(0);
      const key = (p: { x: number; y: number }) => `${p.x},${p.y}`;
      expect(new Set(found.flatMap((b) => b.pixels).map(key))).toEqual(new Set((q.answer as ClickPixelAnswer).regions[0]!.map(key)));
      expect(Object.keys(q.explain.perOption!).sort()).toEqual(['background', 'curve']);
    }
  });
  it('produces >= 1,000 distinct images over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify((make('curve-click-bump', s).payload as ClickPixelPayload).image));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('curve-click-bump: fixed picture and explanation', () => {
  it('the fixed curve is smooth, differs from the drawn one, and the explanation gives the real stretch numbers', () => {
    for (let s = 1; s <= 120; s++) {
      const q = make('curve-click-bump', s, [1, 2, 3, 4, 5][s % 5]);
      const p = q.payload as ClickPixelPayload;
      const sol = p.solution!;
      expect(traceCurve(curveOnly(sol.image)).ok).toBe(true);
      expect(findCurveBumps(traceCurve(curveOnly(sol.image)), 1), `seed ${s}`).toEqual([]);
      expect(renderImage(sol.image).width).toBe(32);
      expect(sol.mark.length).toBeGreaterThan(0);
      const drawn = traceCurve(curveOnly(p.image)).stretches.map((x) => x.length).join(', ');
      expect(q.explain.correct.replace(/\*\*/g, '')).toContain(drawn);
      expect(q.explain.correct).toMatch(/\*\*\d+(, \d+)+\*\*/);
    }
  });
});
