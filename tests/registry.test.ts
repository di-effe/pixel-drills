import { describe, expect, it } from 'vitest';
import { Registry } from '../src/core/registry';

describe('Registry', () => {
  it('registers, gets, rejects duplicates and unknown ids', () => {
    const r = new Registry<number>('t');
    r.register('a', 1);
    expect(r.get('a')).toBe(1);
    expect(() => r.register('a', 2)).toThrow(/duplicate/);
    expect(() => r.get('zz')).toThrow(/unknown/);
    expect(r.ids()).toEqual(['a']);
  });
});
