import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { renderImage, type ImageRef } from '../src/render/image-ref';
import { greyOfL, valueOf } from '../src/render/value';
import { oklabL } from '../src/render/colour';

const make = (id: string, seed: number, difficulty = 3) =>
  generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
type Opts = { options: { id: string; image: ImageRef }[] };
const swatch = (r: ImageRef) => (r.params as { colour: string }).colour;

describe('greyOfL', () => {
  it('round-trips OKLab lightness to within rounding', () => {
    for (const l of [0.1, 0.3, 0.5, 0.7, 0.9]) expect(Math.abs(oklabL(greyOfL(l)) - l)).toBeLessThan(0.01);
  });
});

describe('value-extreme', () => {
  it('the answer is the true extreme by OKLab value, and every other option is explained', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('value-extreme', s, 1 + (s % 5));
      const o = (q.payload as Opts).options;
      const vals = o.map((x) => valueOf(swatch(x.image)));
      const darkest = q.prompt.includes('lowest');
      const best = darkest ? Math.min(...vals) : Math.max(...vals);
      expect(vals[Number(q.answer)], `seed ${s}`).toBe(best);
      expect(vals.filter((v) => v === best)).toHaveLength(1);
      for (const x of o) if (x.id !== q.answer) expect(q.explain.perOption![x.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('value-extreme', s).payload) + make('value-extreme', s).prompt);
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('grayscale-match', () => {
  it('the correct option is the colour picture converted to grey; the others differ', () => {
    for (let s = 1; s <= 80; s++) {
      const q = make('grayscale-match', s, 1 + (s % 5));
      const p = q.payload as Opts & { reference: ImageRef };
      const ref = renderImage({ ...p.reference, params: { ...(p.reference.params as object), grey: true } });
      const imgs = p.options.map((o) => renderImage(o.image));
      const same = (a: typeof ref, b: typeof ref) => a.data.every((v, i) => Math.abs(v - b.data[i]!) <= 1);
      expect(imgs.filter((i) => same(i, ref)).length, `seed ${s}`).toBe(1);
      expect(same(imgs[Number(q.answer)]!, ref)).toBe(true);
    }
  });
});

describe('readability-ab', () => {
  it('the answer has the larger value gap between shape and background', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('readability-ab', s, 1 + (s % 5));
      const gap = (o: { image: ImageRef }) => { const p = o.image.params as { bg: string; fg: string }; return Math.abs(valueOf(p.bg) - valueOf(p.fg)); };
      const [a, b] = (q.payload as Opts).options;
      const [good, bad] = q.answer === '0' ? [a!, b!] : [b!, a!];
      expect(gap(good), `seed ${s}`).toBeGreaterThan(gap(bad) + 0.15);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('readability-ab', s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
