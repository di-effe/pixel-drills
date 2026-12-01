import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadContent, unexplainedDistractors } from '../src/core/content';
import { ItemSchema } from '../src/core/schemas';

const repo = new URL('..', import.meta.url).pathname;

describe('content', () => {
  it('the shipped content validates', () => {
    expect(loadContent(repo).problems).toEqual([]);
  });
  it('reports bad items and undeclared skills', () => {
    const root = mkdtempSync(join(tmpdir(), 'pd-'));
    const m = join(root, 'content/packs/x/01');
    mkdirSync(join(m, 'items'), { recursive: true });
    writeFileSync(join(m, 'module.yaml'), 'id: m\ntitle: M\norder: 1\nskills: [{id: a.b, title: AB}]\n');
    writeFileSync(join(m, 'items/i.yaml'), `
- { id: no-correct, type: mcq, skills: [a.b], difficulty: 1, prompt: p, options: [{id: a, text: x}, {id: b, text: y}], explain: {correct: c} }
- { id: no-explain, type: mcq, skills: [a.b], difficulty: 1, prompt: p }
`);
    writeFileSync(join(m, 'items/j.yaml'), `
- { id: bad-skill, type: mcq, skills: [zzz], difficulty: 1, prompt: p, options: [{id: a, correct: true}, {id: b}], explain: {correct: c} }
`);
    const msgs = loadContent(root).problems.map((p) => p.message).join('\n');
    expect(msgs).toMatch(/at least one correct/);
    expect(msgs).toMatch(/undeclared skill "zzz"/);
    expect(msgs).toMatch(/explain/);
  });
  it('the shipped items explain every distractor', () => {
    expect(loadContent(repo).warnings).toEqual([]);
  });
  it('finds distractors without explanations, including with an answers table', () => {
    const base = { id: 'x', type: 'mcq', skills: ['s'], difficulty: 1, prompt: 'p' };
    const plain = ItemSchema.parse({ ...base, options: [{ id: 'a', correct: true }, { id: 'b' }, { id: 'c' }], explain: { correct: 'c', perOption: { b: 'no' } } });
    expect(unexplainedDistractors(plain)).toEqual(['c']);
    const slotted = ItemSchema.parse({
      ...base, slots: { k: ['1', '2'] }, answers: { 1: 'a', 2: 'b' },
      options: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], explain: { correct: 'c' },
    });
    expect(unexplainedDistractors(slotted)).toEqual(['c']); // a and b are each correct for some slot value
  });
});
