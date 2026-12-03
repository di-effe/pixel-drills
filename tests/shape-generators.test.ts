import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { circleReport, discMask, type Mask } from '../src/graders/analysis/circles';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import type { ImageRef } from '../src/render/image-ref';

const make = (id: string, seed: number, difficulty = 3) =>
  generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
/** Crop the drawn pixels of an image ref to their bounding box as a mask. */
const toMask = (ref: ImageRef): Mask => {
  const px = (ref.params as { pixels: [number, number][] }).pixels;
  const x0 = Math.min(...px.map((p) => p[0])), y0 = Math.min(...px.map((p) => p[1]));
  const w = Math.max(...px.map((p) => p[0])) - x0 + 1, h = Math.max(...px.map((p) => p[1])) - y0 + 1;
  const m: Mask = Array.from({ length: Math.max(w, h) }, () => new Array<boolean>(Math.max(w, h)).fill(false));
  for (const [x, y] of px) m[y - y0]![x - x0] = true;
  return m;
};

describe('discMask / circleReport', () => {
  it('the reference disc is symmetric and matches itself, at every size', () => {
    for (let d = 3; d <= 32; d++) { const r = circleReport(discMask(d)); expect(r.symmetric, `d=${d}`).toBe(true); expect(r.diff).toBe(0); }
  });
});

describe('circle-pick-best', () => {
  it('is deterministic for a fixed seed', () => expect(make('circle-pick-best', 4)).toEqual(make('circle-pick-best', 4)));
  it('exactly one option is the clean disc; the rest are explained', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('circle-pick-best', s, 1 + (s % 5));
      const opts = (q.payload as { options: { id: string; image: ImageRef }[] }).options;
      expect(opts).toHaveLength(4);
      const clean = opts.filter((o) => { const m = toMask(o.image); return circleReport(m).diff === 0 && m.length >= 5; });
      expect(clean.map((o) => o.id), `seed ${s}`).toEqual([q.answer]);
      for (const o of opts) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('circle-pick-best', s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('circle-click-bump', () => {
  it('the answer is one pixel that breaks the symmetry', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('circle-click-bump', s, 1 + (s % 5));
      const a = q.answer as ClickPixelAnswer;
      expect(a.regions[0]).toHaveLength(1);
      const m = toMask((q.payload as ClickPixelPayload).image);
      // a dent has no drawn pixel at the answer, so only check symmetry of the drawing
      expect(circleReport(m).symmetric || m.length === 0, `seed ${s}`).toBe(false);
    }
  });
  it('produces >= 1,000 distinct images over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify((make('circle-click-bump', s).payload as ClickPixelPayload).image));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('silhouette-guess', () => {
  it('has 4 distinct options, the answer among them, every distractor explained', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('silhouette-guess', s, 1 + (s % 5));
      const opts = (q.payload as { options: { id: string }[] }).options.map((o) => o.id);
      expect(new Set(opts).size).toBe(4);
      expect(opts).toContain(q.answer);
      for (const id of opts) if (id !== q.answer) expect(q.explain.perOption![id]).toBeTruthy();
      expect((q.payload as { figure: { params: { pixels: unknown[] } } }).figure.params.pixels.length).toBeGreaterThan(15);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('silhouette-guess', s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('circle-click-bump: fixed picture and explanation', () => {
  it('the fixed circle differs from the drawn one exactly at the flaw, and the explanation names the side', () => {
    for (let s = 1; s <= 120; s++) {
      const q = generators.get('circle-click-bump')(createRng(s), { seed: s, difficulty: [1, 2, 3, 4, 5][s % 5] }, { source: 'test' });
      const p = q.payload as import('../src/questions/click-pixel').ClickPixelPayload;
      const k = (xy: [number, number]) => xy.join(',');
      const drawn = new Set((p.image.params as { pixels: [number, number][] }).pixels.map(k));
      const fixed = new Set((p.solution!.image.params as { pixels: [number, number][] }).pixels.map(k));
      const diff = [...drawn].filter((x) => !fixed.has(x)).concat([...fixed].filter((x) => !drawn.has(x)));
      expect(diff, `seed ${s}`).toEqual(p.solution!.mark.map((m) => `${m.x},${m.y}`));
      expect(q.explain.correct).toMatch(/On the (top|bottom|left|right|top-left|top-right|bottom-left|bottom-right) edge/);
      expect(q.explain.correct).toMatch(q.provenance.params && (q.provenance.params as { flaw: string }).flaw === 'bump' ? /has no pixel there/ : /is filled/);
    }
  });
});
