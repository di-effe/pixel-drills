import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import { renderImage } from '../src/render/image-ref';

const make = (seed: number, difficulty = 3) =>
  generators.get('multi-object-consistency')(createRng(seed), { seed, difficulty }, { source: 'test' });

describe('multi-object-consistency generator', () => {
  it('is deterministic for a fixed seed', () => expect(make(7)).toEqual(make(7)));
  it('answer is exactly one object: non-empty, inside one 32 px cell, never floor', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make(s, 1 + (s % 5));
      const a = q.answer as ClickPixelAnswer, p = q.payload as ClickPixelPayload;
      const region = a.regions[0]!;
      expect(region.length, `seed ${s}`).toBeGreaterThan(40);
      expect(new Set(region.map((px) => Math.floor(px.x / 32))).size).toBe(1);
      for (const px of region) expect(p.labels!.keys[p.labels!.cells[px.y * 96 + px.x]!]).toMatch(/^o\d$/);
    }
  });
  it('explains the floor and both consistent objects', () => {
    const q = make(3);
    expect(Object.keys(q.explain.perOption!)).toHaveLength(3);
    expect(q.explain.correct).toMatch(/lit from the/);
    expect(q.hint).toBeTruthy();
  });
  it('renders a 96x32 scene', () => {
    const img = renderImage((make(5).payload as ClickPixelPayload).image);
    expect([img.width, img.height]).toEqual([96, 32]);
  });
  it('produces >= 1,000 distinct scenes over 1,000 seeds, at every difficulty it can', { timeout: 60000 }, () => {
    for (const d of [1, 3, 5]) {
      const seen = new Set<string>();
      for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify((make(s, d).payload as ClickPixelPayload).image));
      expect(seen.size, `difficulty ${d}`).toBeGreaterThanOrEqual(1000);
    }
  });
});
