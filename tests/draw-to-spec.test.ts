import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators, questionTypes } from '../src/core/registry';
import '../src/generators';
import '../src/questions';
import { gradeDrawing, type DrawToSpecAnswer } from '../src/questions/draw-to-spec';
import type { EditorPayload } from '../src/ui/mini-editor';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const def = questionTypes.get('draw-to-spec');
const IDS = ['draw-circle', 'draw-line-ratio'];

describe.each(IDS)('%s', (id) => {
  it('is deterministic', () => expect(make(id, 9)).toEqual(make(id, 9)));
  it('starts blank, the stored solution passes, a blank grid fails as empty', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make(id, s, 1 + (s % 5));
      const p = q.payload as EditorPayload, a = q.answer as DrawToSpecAnswer;
      expect(p.cells.every((c) => c === 0)).toBe(true);
      const r = gradeDrawing(q, a.solution!);
      expect(r.pass, `seed ${s}: ${r.messages.join(' | ')}`).toBe(true);
      expect(def.check(q, a.solution)).toBe(true);
      expect(def.check(q, p.cells)).toBe(false);
      expect(gradeDrawing(q, p.cells).kinds).toEqual(['empty']);
      for (const k of ['empty', 'other']) expect(q.explain.perOption![k]).toBeTruthy();
      expect(q.hint).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make(id, s, 1 + (s % 5))));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('draw-circle / draw-line-ratio rejections', () => {
  const flip = (q: ReturnType<typeof make>, edit: (c: number[], w: number) => void): number[] => {
    const c = [...(q.answer as DrawToSpecAnswer).solution!]; edit(c, (q.payload as EditorPayload).w); return c;
  };
  it('a circle with a stray pixel, or the wrong size, fails', () => {
    for (let s = 1; s <= 50; s++) {
      const q = make('draw-circle', s);
      const stray = flip(q, (c, w) => { c[0] = 1; });
      expect(def.check(q, stray), `stray ${s}`).toBe(false);
      expect(def.choiceKeys!(q, stray).length).toBeGreaterThan(0);
      const lopsided = flip(q, (c) => { const i = c.indexOf(1); c[i] = 0; });
      expect(def.check(q, lopsided), `lopsided ${s}`).toBe(false);
    }
  });
  it('a line with one extra pixel (a double) or a removed pixel (a jaggy) fails with the right kind', () => {
    let doubles = 0, jaggies = 0;
    for (let s = 1; s <= 80; s++) {
      const q = make('draw-line-ratio', s);
      const cells = (q.answer as DrawToSpecAnswer).solution!;
      const first = cells.indexOf(1);
      const w = (q.payload as EditorPayload).w;
      const dbl = [...cells]; dbl[first + w] = 1; // pixel under the first one: an L-corner with the line
      expect(def.check(q, dbl), `double ${s}`).toBe(false);
      if (def.choiceKeys!(q, dbl).includes('double')) doubles++;
      const gap = [...cells]; gap[cells.indexOf(1, first + 2)] = 0; // a hole inside the line
      expect(def.check(q, gap), `gap ${s}`).toBe(false);
      if (def.choiceKeys!(q, gap).length) jaggies++;
    }
    expect(doubles).toBeGreaterThan(40);
    expect(jaggies).toBeGreaterThan(40);
  });
});
