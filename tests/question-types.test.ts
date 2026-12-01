import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators, questionTypes } from '../src/core/registry';
import '../src/generators';
import '../src/questions';
import type { ClickPixelAnswer } from '../src/questions/click-pixel';
import { tokenizeInline } from '../src/ui/inline-md';

describe('question types', () => {
  it('registers dir-ring, pick-correct, spot-error and order', () => {
    expect(questionTypes.ids()).toEqual(expect.arrayContaining(['dir-ring', 'pick-correct', 'spot-error', 'order', 'slider-estimate']));
  });
  it('every generator emits a registered type whose check accepts its own answer and rejects others', () => {
    for (const id of generators.ids()) {
      for (let s = 1; s <= 30; s++) {
        const q = generators.get(id)(createRng(s), { seed: s, difficulty: 1 + (s % 5) }, { source: 'test' });
        const def = questionTypes.get(q.type);
        // click-pixel answers are regions; a right answer is one click inside the region.
        // fix-pixels answers are check specs; the learner submits edited cells, so use the stored known repair.
        const right = q.type === 'click-pixel' ? [(q.answer as ClickPixelAnswer).regions[0]![0]!]
          : q.type === 'fix-pixels' || q.type === 'draw-to-spec' ? (q.answer as { solution: number[] }).solution : q.answer;
        expect(def.check(q, right), `${id} #${s}`).toBe(true);
        expect(def.check(q, q.type === 'click-pixel' || q.type === 'fix-pixels' || q.type === 'draw-to-spec' ? [] : '__nope__'), `${id} #${s}`).toBe(false);
        expect(q.hint, `${id} has a hint`).toBeTruthy();
      }
    }
  });
});

describe('inline markdown', () => {
  it('tokenizes bold, italic, code and plain text', () => {
    expect(tokenizeInline('a **b** *c* `d` e')).toEqual([
      { kind: 'text', text: 'a ' }, { kind: 'strong', text: 'b' }, { kind: 'text', text: ' ' },
      { kind: 'em', text: 'c' }, { kind: 'text', text: ' ' }, { kind: 'code', text: 'd' }, { kind: 'text', text: ' e' },
    ]);
  });
  it('never produces HTML: angle brackets stay text', () => {
    expect(tokenizeInline('<b>x</b>')).toEqual([{ kind: 'text', text: '<b>x</b>' }]);
  });
});
