import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { expandItem } from '../src/core/items';
import { ItemSchema } from '../src/core/schemas';
import { questionTypes } from '../src/core/registry';
import '../src/questions';
import { wrongPairs, type PairPayload } from '../src/questions/pair-match';

const item = ItemSchema.parse({
  id: 'pm', type: 'pair-match', skills: ['a.b'], difficulty: 2, prompt: 'Match.',
  pairs: [{ id: 'x', left: 'LX', right: 'RX' }, { id: 'y', left: 'LY', right: 'RY' }, { id: 'z', left: 'LZ', right: 'RZ' }],
  explain: { correct: 'c', perOption: { x: 'x', y: 'y', z: 'z' } },
});

describe('pair-match', () => {
  it('expands with both columns shuffled and an answer aligned to the left column', () => {
    const lefts = new Set<string>(), rights = new Set<string>();
    for (let s = 1; s <= 40; s++) {
      const q = expandItem(item, createRng(s), { source: 't', seed: s });
      const p = q.payload as PairPayload;
      lefts.add(p.left.map((l) => l.id).join()); rights.add(p.right.map((r) => r.id).join());
      expect(q.answer).toEqual(p.left.map((l) => l.id)); // the partner of left i is the right item with the same id
    }
    expect(lefts.size).toBeGreaterThan(1);
    expect(rights.size).toBeGreaterThan(1);
  });
  it('checks exactly and names the wrongly matched terms', () => {
    const q = expandItem(item, createRng(3), { source: 't', seed: 3 });
    const a = q.answer as string[], def = questionTypes.get('pair-match');
    expect(def.check(q, a)).toBe(true);
    const swapped = [a[1]!, a[0]!, ...a.slice(2)];
    expect(def.check(q, swapped)).toBe(false);
    const leftIds = (q.payload as PairPayload).left.map((l) => l.id);
    expect(wrongPairs(leftIds, a, swapped)).toEqual([leftIds[0], leftIds[1]]);
  });
  it('rejects duplicate right texts and too few pairs', () => {
    expect(() => ItemSchema.parse({ ...item, pairs: [{ id: 'a', left: 'l', right: 'r' }, { id: 'b', left: 'm', right: 'r' }] })).toThrow();
    expect(() => ItemSchema.parse({ ...item, pairs: [{ id: 'a', left: 'l', right: 'r' }] })).toThrow();
  });
});
