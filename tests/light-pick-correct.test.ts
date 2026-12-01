import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import type { LightDirectionPayload } from '../src/generators/light-direction';
import { renderImage } from '../src/render/image-ref';
import type { LightPickPayload } from '../src/generators/light-pick-correct';

const make = (seed: number, difficulty = 3) =>
  generators.get('light-pick-correct')(createRng(seed), { seed, difficulty }, { source: 'test' });

describe('light-pick-correct generator', () => {
  it('is deterministic for a fixed seed', () => {
    expect(make(42)).toEqual(make(42));
  });
  it('has one correct answer and explains the 3 distractors', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make(s, 1 + (s % 5));
      const p = q.payload as LightPickPayload;
      expect(p.options).toHaveLength(4);
      expect(p.options.some((o) => o.id === q.answer)).toBe(true);
      expect(Object.keys(q.explain.perOption!)).toHaveLength(3);
      expect(q.explain.perOption![q.answer as string]).toBeUndefined();
    }
  });
  it('all four images differ, and only the correct one matches the lamp without error', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make(s);
      const p = q.payload as LightPickPayload;
      const imgs = p.options.map((o) => Array.from(renderImage(o.image).data).join(','));
      expect(new Set(imgs).size).toBe(4);
      const correct = p.options.find((o) => o.id === q.answer)!.image.params as LightDirectionPayload;
      expect(correct.dir).toBe(p.lamp);
      expect(correct.error).toBeUndefined();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make(s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
