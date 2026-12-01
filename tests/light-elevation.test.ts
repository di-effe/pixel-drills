import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import type { SpotErrorPayload } from '../src/generators/shading-spot-error';

const make = (seed: number, difficulty = 3) =>
  generators.get('light-elevation')(createRng(seed), { seed, difficulty }, { source: 'test' });

describe('light-elevation generator', () => {
  it('is deterministic', () => expect(make(11)).toEqual(make(11)));
  it('answer is one of the options; every other option is explained', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make(s, 1 + (s % 5));
      const p = q.payload as SpotErrorPayload;
      expect(p.options.map((o) => o.id)).toContain(q.answer);
      expect(Object.keys(q.explain.perOption!)).toHaveLength(p.options.length - 1);
      expect(q.explain.perOption![q.answer as string]).toBeUndefined();
    }
  });
  it('easy levels offer two options, harder ones three', () => {
    expect((make(1, 1).payload as SpotErrorPayload).options).toHaveLength(2);
    expect((make(1, 4).payload as SpotErrorPayload).options).toHaveLength(3);
  });
  it('produces >= 1,000 distinct images over 1,000 seeds', { timeout: 60000 }, () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify((make(s).payload as SpotErrorPayload).image));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
