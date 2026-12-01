import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadContent } from '../src/core/content';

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
});
