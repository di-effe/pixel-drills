import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';

describe('rng', () => {
  it('is deterministic for a seed', () => {
    const a = createRng(42), b = createRng(42);
    expect(Array.from({ length: 20 }, () => a.next())).toEqual(Array.from({ length: 20 }, () => b.next()));
  });
  it('differs across seeds', () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });
  it('int stays in range and shuffle keeps elements', () => {
    const r = createRng(7);
    for (let i = 0; i < 500; i++) { const n = r.int(3, 5); expect(n >= 3 && n <= 5).toBe(true); }
    expect(r.shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it('forks are deterministic', () => {
    expect(createRng(9).fork('x').next()).toBe(createRng(9).fork('x').next());
  });
});
