import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { findCurveBumps, traceCurve } from '../src/graders/analysis/curves';
import { checkClicks, type ClickPixelAnswer, type ClickPixelPayload } from '../src/questions/click-pixel';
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
  it('the target is exact: the moved pixel and the gap it left, inside the stretch findCurveBumps flags, tolerance 0', () => {
    const key = (p: { x: number; y: number }) => `${p.x},${p.y}`;
    for (let s = 1; s <= 300; s++) {
      const q = make('curve-click-bump', s, 1 + (s % 5));
      const p = q.payload as ClickPixelPayload;
      const ans = q.answer as ClickPixelAnswer;
      expect(ans.tolerance).toBe(0);
      expect(ans.regions).toHaveLength(1);
      const target = ans.regions[0]!;
      expect(target, `seed ${s}`).toHaveLength(2);
      const drawn = new Set((p.image.params as { pixels: [number, number][] }).pixels.map(([x, y]) => `${x},${y}`));
      const onCurve = target.filter((t) => drawn.has(key(t)));
      expect(onCurve, `seed ${s}: one target pixel is drawn, the other is the gap`).toHaveLength(1);
      const [a, b] = target as [{ x: number; y: number }, { x: number; y: number }];
      expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)), `seed ${s}: the pixel sits next to its gap`).toBe(1);
      expect(bumps(p.image).length, `seed ${s}: the grader also sees the curve as bumpy`).toBeGreaterThan(0);
      // the near-miss area (label 'stretch') sits around the moved pixel, not somewhere else on the curve
      const labels0 = p.labels!;
      for (let i = 0; i < labels0.cells.length; i++) if (labels0.keys[labels0.cells[i]!] === 'stretch') {
        const x = i % labels0.w, y = Math.floor(i / labels0.w);
        expect(Math.max(Math.abs(x - onCurve[0]!.x), Math.abs(y - onCurve[0]!.y)), `seed ${s}`).toBeLessThanOrEqual(8);
      }
      expect(new Set(p.solution!.mark.map(key))).toEqual(new Set(target.map(key)));
      // every label that a wrong click can land on is explained
      const labels = p.labels!;
      for (const t of target) expect(labels.keys[labels.cells[t.y * labels.w + t.x]!]).toBe('bump');
      expect(Object.keys(q.explain.perOption!).sort()).toEqual(['background', 'curve', 'stretch']);
    }
  });
  it('a click one pixel off the target is wrong', () => {
    const q = make('curve-click-bump', 7, 1);
    const ans = q.answer as ClickPixelAnswer;
    const t = ans.regions[0]!;
    const near = [{ x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 0 }, { x: 1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: 1 }, { x: 1, y: 1 }]
      .map((d) => ({ x: t[0]!.x + d.x, y: t[0]!.y + d.y }))
      .filter((c) => !t.some((p) => p.x === c.x && p.y === c.y));
    for (const c of near) expect(checkClicks(ans, [c])).toBe(false);
    for (const p of t) expect(checkClicks(ans, [p])).toBe(true);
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
