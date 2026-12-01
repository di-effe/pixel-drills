import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { findDoubles } from '../src/graders/analysis/lines';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import { PixelBuffer } from '../src/render/buffer';
import { renderImage, type ImageRef } from '../src/render/image-ref';

const make = (id: string, seed: number, difficulty = 3) =>
  generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const same = (a: PixelBuffer, b: PixelBuffer) => a.data.every((v, i) => v === b.data[i]);

describe('outline-style-identify', () => {
  it('is deterministic, the answer is an option, every other option is explained', () => {
    expect(make('outline-style-identify', 3)).toEqual(make('outline-style-identify', 3));
    for (let s = 1; s <= 100; s++) {
      const q = make('outline-style-identify', s, 1 + (s % 5));
      const ids = (q.payload as { options: { id: string }[] }).options.map((o) => o.id);
      expect(ids).toContain(q.answer);
      for (const id of ids) if (id !== q.answer) expect(q.explain.perOption![id]).toBeTruthy();
    }
  });
  it('the four styles draw four different images of the same form', () => {
    const q = make('outline-style-identify', 5, 4);
    const p = (q.payload as { image: ImageRef }).image;
    const imgs = ['none', 'black', 'coloured', 'selout'].map((style) => renderImage({ ...p, params: { ...(p.params as object), style } }));
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(same(imgs[i]!, imgs[j]!), `${i} vs ${j}`).toBe(false);
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('outline-style-identify', s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('selout-pick-correct', () => {
  it('has 4 distinct images and 3 explained wrong options', () => {
    for (let s = 1; s <= 80; s++) {
      const q = make('selout-pick-correct', s, 1 + (s % 5));
      const opts = (q.payload as { options: { id: string; image: ImageRef }[] }).options;
      const imgs = opts.map((o) => renderImage(o.image));
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(same(imgs[i]!, imgs[j]!), `seed ${s}`).toBe(false);
      for (const o of opts) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('selout-pick-correct', s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('outline-doubles-click', () => {
  it('the answer is the one pixel `findDoubles` flags on the outline', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('outline-doubles-click', s, 1 + (s % 5));
      const p = (q.payload as ClickPixelPayload).image.params as { ring: [number, number][] };
      const ring = new PixelBuffer(32, 32);
      for (const [x, y] of p.ring) ring.set(x, y, [255, 255, 255]);
      const found = findDoubles(ring);
      const ans = (q.answer as ClickPixelAnswer).regions[0]!;
      expect(found, `seed ${s}`).toEqual(ans);
    }
  });
  it('produces >= 1,000 distinct images over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify((make('outline-doubles-click', s).payload as ClickPixelPayload).image));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
