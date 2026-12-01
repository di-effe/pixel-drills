import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators, questionTypes } from '../src/core/registry';
import '../src/generators';
import '../src/questions';
import type { AnimScrubPayload } from '../src/questions/anim-scrub';
import { planHop } from '../src/render/anim';
import { renderImage, type ImageRef } from '../src/render/image-ref';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const cy = (r: ImageRef): number => (r.params as { cy: number }).cy;

describe('planHop', () => {
  it('starts and ends on the ground, squashed, and peaks in the middle', () => {
    const h = planHop(9, 8, 20);
    expect(h.frames).toHaveLength(9);
    const [a, mid, z] = [h.frames[0]!, h.frames[4]!, h.frames[8]!];
    expect(a.cy + a.ry).toBeCloseTo(h.groundY);
    expect(z.cy + z.ry).toBeCloseTo(h.groundY);
    expect(mid.cy).toBeLessThan(a.cy - 15);
    expect(a.rx).toBeGreaterThan(a.ry);
  });
});

describe('anim-wrong-frame', () => {
  it('is deterministic and the answer is the one frame off the arc', () => {
    expect(make('anim-wrong-frame', 4)).toEqual(make('anim-wrong-frame', 4));
    for (let s = 1; s <= 200; s++) {
      const q = make('anim-wrong-frame', s, 1 + (s % 5));
      const frames = (q.payload as AnimScrubPayload).frames;
      const odd = frames.findIndex((f) => f.id === q.answer);
      expect(odd, `seed ${s}`).toBeGreaterThan(0);
      expect(odd).toBeLessThan(frames.length - 1);
      // Rebuild the clean hop from the provenance numbers is overkill: check the odd frame is the biggest second difference.
      const ys = frames.map((f) => cy(f.image) + (f.image.params as { ry: number }).ry); // bottom edge: squash does not move it
      // A parabola has a constant second difference; the odd frame is the one that deviates most from it.
      const second = ys.map((_, i) => (i === 0 || i === ys.length - 1 ? NaN : ys[i - 1]! - 2 * ys[i]! + ys[i + 1]!));
      const inner = second.filter((v) => !Number.isNaN(v)).sort((a, b) => a - b);
      const typical = inner[Math.floor(inner.length / 2)]!;
      const bend = second.map((v) => (Number.isNaN(v) ? 0 : Math.abs(v - typical)));
      // A neighbour of the odd frame also bends, but never more than the odd frame itself.
      expect(bend.indexOf(Math.max(...bend)), `seed ${s}`).toBe(odd);
      for (const f of frames) if (f.id !== q.answer) expect(q.explain.perOption![f.id]).toBeTruthy();
      for (const f of frames) renderImage(f.image);
    }
  });
  it('accepts the odd frame only', () => {
    const q = make('anim-wrong-frame', 7);
    const def = questionTypes.get('anim-scrub');
    expect(def.check(q, q.answer)).toBe(true);
    expect(def.check(q, 'f0')).toBe(false);
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('anim-wrong-frame', s, 1 + (s % 5)).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('anim-order-frames', () => {
  it('the answer lists the frames left to right, and the pool is shuffled', () => {
    let shuffled = 0;
    for (let s = 1; s <= 200; s++) {
      const q = make('anim-order-frames', s, 1 + (s % 5));
      const items = (q.payload as { items: { id: string; image: ImageRef }[] }).items;
      const xs = (q.answer as string[]).map((id) => (items.find((i) => i.id === id)!.image.params as { cx: number }).cx);
      for (let i = 1; i < xs.length; i++) expect(xs[i]!, `seed ${s}`).toBeGreaterThan(xs[i - 1]!);
      if (items.map((i) => i.id).join() !== (q.answer as string[]).join()) shuffled++;
    }
    expect(shuffled).toBeGreaterThan(150);
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('anim-order-frames', s, 1 + (s % 5)).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('anim-arc-check', () => {
  const gen = (s: number, d = 3) => generators.get('anim-arc-check')(createRng(s), { seed: s, difficulty: d }, { source: 'test' });
  it('only the parabola chart has gaps that shrink toward the apex; the others are explained', () => {
    for (let s = 1; s <= 100; s++) {
      const q = gen(s, [1, 2, 3, 4, 5][s % 5]);
      const opts = (q.payload as { options: { id: string; image: { params: { points: { y: number }[] } } }[] }).options;
      const kind = (pts: { y: number }[]) => {
        const half = Math.floor(pts.length / 2), gaps = pts.slice(0, half).map((p, i) => i ? Math.abs(pts[i - 1]!.y - p.y) : 0).slice(1);
        const first = gaps[0]!, last = gaps[gaps.length - 1]!;
        return Math.abs(first - last) < 1 ? 'linear' : first > last ? 'parabola' : 'floaty';
      };
      for (const o of opts) expect(kind(o.image.params.points), `seed ${s} ${o.id}`).toBe(o.id);
      expect(q.answer).toBe('parabola');
      for (const o of opts) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(gen(s, [1, 2, 3, 4, 5][s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
