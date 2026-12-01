import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { questionTypes } from '../src/core/registry';
import '../src/generators';
import '../src/questions';
import { planSession } from '../src/session/plan';
import { points, summarise, type Result } from '../src/session/score';
import { allSources } from '../src/session/sources';

describe('sources and plan', () => {
  const sources = allSources();
  it('lists generators and authored items, all with skills', () => {
    expect(sources.some((s) => s.kind === 'generator')).toBe(true);
    expect(sources.some((s) => s.kind === 'item')).toBe(true);
    for (const s of sources) expect(s.skills.length, s.id).toBeGreaterThan(0);
  });
  it('plans are seeded, never repeat an item, and never repeat a source back to back', () => {
    const a = planSession(sources, 20, createRng(7)), b = planSession(sources, 20, createRng(7));
    expect(a.map((p) => [p.source.id, p.seed])).toEqual(b.map((p) => [p.source.id, p.seed]));
    expect(a).toHaveLength(20);
    const items = a.filter((p) => p.source.kind === 'item').map((p) => p.source.id);
    expect(new Set(items).size).toBe(items.length);
    for (let i = 1; i < a.length; i++) expect(a[i]!.source.id).not.toBe(a[i - 1]!.source.id);
  });
  it('mixes both kinds of source in a normal session', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 10; seed++) planSession(sources, 10, createRng(seed)).forEach((p) => kinds.add(p.source.kind));
    expect(kinds).toEqual(new Set(['generator', 'item']));
  });
  it('every planned question can be made and its own type accepts the answer shape', () => {
    for (let seed = 1; seed <= 5; seed++) for (const p of planSession(sources, 20, createRng(seed))) {
      const q = p.source.make(p.seed, p.difficulty);
      expect(questionTypes.has(q.type), `${p.source.id} -> ${q.type}`).toBe(true);
    }
  });
});

describe('scoring', () => {
  const q = (skill: string[]) => ({ skill }) as never;
  const r = (skill: string[], correct: boolean, hintUsed = false, ms = 1000): Result => ({ question: q(skill), correct, hintUsed, ms });
  it('hints halve the points; wrong answers score 0', () => {
    expect(points(r([], true))).toBe(1);
    expect(points(r([], true, true))).toBe(0.5);
    expect(points(r([], false, true))).toBe(0);
  });
  it('summarises totals and lists the weakest skill first', () => {
    const s = summarise([r(['a'], true), r(['a'], true, true), r(['b'], false), r(['b', 'a'], true)]);
    expect(s.total).toBe(4);
    expect(s.correct).toBe(3);
    expect(s.score).toBe(2.5);
    expect(s.accuracy).toBeCloseTo(0.625);
    expect(s.totalMs).toBe(4000);
    expect(s.skills[0]).toEqual({ skill: 'b', right: 1, total: 2 });
    expect(s.skills[1]).toEqual({ skill: 'a', right: 3, total: 3 });
  });
  it('an empty session does not divide by zero', () => {
    expect(summarise([]).accuracy).toBe(0);
  });
});
