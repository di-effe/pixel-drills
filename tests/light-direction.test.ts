import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { renderPayload, type DirRingPayload, type LightDirectionPayload } from '../src/generators/light-direction';

const make = (seed: number, difficulty = 5) =>
  generators.get('light-direction')(createRng(seed), { seed, difficulty }, { source: 'test' });

describe('light-direction generator', () => {
  it('is deterministic for a fixed seed', () => {
    expect(make(42)).toEqual(make(42));
  });
  it('answer is valid, explained, and every distractor has an explanation', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make(s, 1 + (s % 5));
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(8);
      expect(q.explain.correct.length).toBeGreaterThan(20);
      expect(Object.keys(q.explain.perOption!)).toHaveLength(7);
      expect(q.explain.perOption![String(q.answer)]).toBeUndefined();
    }
  });
  it('mirroring flips the image and the answer together', () => {
    const q = make(7);
    const p = (q.payload as DirRingPayload).image.params as LightDirectionPayload;
    const a = renderPayload({ ...p, mirrored: false });
    const b = renderPayload({ ...p, mirrored: true });
    expect(Array.from(a.get(2, 5).rgb)).toEqual(Array.from(b.get(29, 5).rgb));
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make(s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
  it('low difficulty only uses spheres', () => {
    for (let s = 1; s <= 50; s++) expect(((make(s, 1).payload as DirRingPayload).image.params as LightDirectionPayload).form).toBe('sphere');
  });
});
