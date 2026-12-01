import { describe, expect, it } from 'vitest';
import { bundledModules } from '../src/core/content-bundle';
import { expandItem, slotKeys } from '../src/core/items';
import { questionTypes } from '../src/core/registry';
import { createRng } from '../src/core/rng';
import { ItemSchema, type Item } from '../src/core/schemas';
import '../src/questions';

const base = {
  id: 'x', type: 'mcq', skills: ['s'], difficulty: 1 as const, prompt: 'Q {c}?',
  options: [{ id: 'a', text: 'A {c}' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }],
  explain: { correct: 'Because {c}.', perOption: { b: 'no {c}', c: 'no' } },
};
const exp = (item: Item, seed: number) => expandItem(item, createRng(seed), { source: 't', seed });

describe('expandItem', () => {
  const plain: Item = ItemSchema.parse({ ...base, prompt: 'Q?', options: base.options.map((o, i) => ({ ...o, correct: i === 0 })), variants: [{ prompt: 'Q2?' }, { prompt: 'Q3?' }] });
  it('is deterministic and shuffles option order over seeds', () => {
    expect(exp(plain, 5)).toEqual(exp(plain, 5));
    const orders = new Set<string>();
    for (let s = 1; s <= 60; s++) orders.add((exp(plain, s).payload as { options: { id: string }[] }).options.map((o) => o.id).join(''));
    expect(orders.size).toBe(6);
  });
  it('rotates prompt variants', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 60; s++) seen.add(exp(plain, s).prompt);
    expect(seen).toEqual(new Set(['Q?', 'Q2?', 'Q3?']));
  });
  it('answer follows the correct option id, whatever the order', () => {
    for (let s = 1; s <= 30; s++) expect(exp(plain, s).answer).toBe('a');
  });
  it('multi-correct items give a sorted array answer and multi payload', () => {
    const multi = ItemSchema.parse({ ...base, prompt: 'Q?', options: base.options.map((o, i) => ({ ...o, correct: i !== 1 })) });
    const q = exp(multi, 3);
    expect(q.answer).toEqual(['a', 'c']);
    expect((q.payload as { multi: boolean }).multi).toBe(true);
    expect(questionTypes.get('mcq').check(q, ['a', 'c'])).toBe(true);
    expect(questionTypes.get('mcq').check(q, ['a'])).toBe(false);
  });
  it('slots fill prompt, options and explanations; answers table picks the correct id per value', () => {
    const slotted = ItemSchema.parse({ ...base, slots: { c: ['red', 'blue'] }, answers: { red: 'a', blue: 'b' } });
    const seen = new Set<string>();
    for (let s = 1; s <= 40; s++) {
      const q = exp(slotted, s);
      const slot = (q.provenance.params as { slots: { c: string } }).slots.c;
      seen.add(slot);
      expect(q.prompt).toBe(`Q ${slot}?`);
      expect(q.answer).toBe(slot === 'red' ? 'a' : 'b');
      expect(q.explain.correct).toBe(`Because ${slot}.`);
      expect(q.explain.perOption!.b).toBe(`no ${slot}`);
    }
    expect(seen.size).toBe(2);
  });
  it('slotKeys enumerates combinations', () => {
    expect(slotKeys({ a: ['1', '2'], b: ['x', 'y'] })).toEqual(['1|x', '1|y', '2|x', '2|y']);
    expect(slotKeys(undefined)).toEqual(['']);
  });
  it('schema rejects slotted items with a missing answers entry or an unknown option id', () => {
    expect(ItemSchema.safeParse({ ...base, slots: { c: ['red', 'blue'] }, answers: { red: 'a' } }).success).toBe(false);
    expect(ItemSchema.safeParse({ ...base, slots: { c: ['red'] }, answers: { red: 'zz' } }).success).toBe(false);
  });
});

describe('bundled content', () => {
  it('every authored item expands into a question its type accepts', () => {
    const mods = bundledModules();
    expect(mods.length).toBeGreaterThan(0);
    for (const m of mods) for (const { item } of m.items) for (let s = 1; s <= 10; s++) {
      const q = exp(item, s);
      const def = questionTypes.get(q.type);
      expect(def.check(q, q.answer), `${item.id} #${s}`).toBe(true);
    }
  });
});

describe('item figures', () => {
  const withFigure: Item = ItemSchema.parse({
    ...base, prompt: 'Q?', options: base.options.map((o, i) => ({ ...o, correct: i === 0 })),
    slots: { c: ['2', '3'] }, answers: { '2': 'a', '3': 'a' },
    figure: { renderer: 'lines-figure', params: { ratio: '{c}', length: 12 } },
  });
  it('is carried into the mcq payload, with slot values substituted into string params', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 30; s++) {
      const fig = (exp(withFigure, s).payload as { figure: { renderer: string; params: { ratio: string } } }).figure;
      expect(fig.renderer).toBe('lines-figure');
      seen.add(fig.params.ratio);
    }
    expect(seen).toEqual(new Set(['2', '3']));
  });
  it('every authored figure names a registered renderer and draws', async () => {
    await import('../src/generators');
    const { renderers } = await import('../src/core/registry');
    const { renderImage } = await import('../src/render/image-ref');
    let n = 0;
    for (const m of bundledModules()) for (const { item } of m.items) {
      if (!item.figure) continue;
      n++;
      expect(renderers.has(item.figure.renderer), item.id).toBe(true);
      const params = Object.fromEntries(Object.entries(item.figure.params).map(([k, v]) => [k, typeof v === 'string' ? v.replace(/\{\w+\}/g, '2') : v]));
      expect(renderImage({ renderer: item.figure.renderer, params }).width, item.id).toBeGreaterThan(0);
    }
    expect(n).toBeGreaterThanOrEqual(9);
  });
});
