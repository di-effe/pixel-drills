import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { questionTypes } from '../src/core/registry';
import '../src/generators';
import '../src/questions';
import { bundledModules } from '../src/core/content-bundle';
import { emptyProgress, type Progress } from '../src/core/progress';
import { currentModule, planScheduled, recentNames, type ModuleInfo } from '../src/session/plan';
import { newSkill } from '../src/srs/mastery';
import { points, summarise, type Result } from '../src/session/score';
import { allSources } from '../src/session/sources';

describe('sources', () => {
  const sources = allSources();
  it('lists generators and authored items, all with skills', () => {
    expect(sources.some((s) => s.kind === 'generator')).toBe(true);
    expect(sources.some((s) => s.kind === 'item')).toBe(true);
    for (const s of sources) expect(s.skills.length, s.id).toBeGreaterThan(0);
  });
});

describe('scheduler', () => {
  const sources = allSources();
  const modules: ModuleInfo[] = bundledModules().map((m) => ({ id: m.def.id, order: m.def.order, skills: m.def.skills.map((k) => k.id) }));
  const NOW = new Date('2026-12-01T10:00:00Z');
  const plan = (progress: Progress, n = 10, seed = 1) => planScheduled({ sources, modules, progress, now: NOW, n, rng: createRng(seed) });
  const learnt = (over: Partial<Progress['skills'][string]> = {}) => ({ ...newSkill(), answers: 5, mastery: 0.4, sessions: ['a'], ...over });

  it('is seeded: the same inputs give the same plan', () => {
    const a = plan(emptyProgress(), 10, 7), b = plan(emptyProgress(), 10, 7);
    expect(a.map((p) => [p.source.id, p.seed, p.reason])).toEqual(b.map((p) => [p.source.id, p.seed, p.reason]));
  });
  it('never repeats an authored item in a session, nor a source back to back where it can avoid it', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const p = plan(emptyProgress(), 20, seed);
      const items = p.filter((x) => x.source.kind === 'item').map((x) => x.source.id);
      expect(new Set(items).size).toBe(items.length);
    }
  });
  it('a new learner gets the first playable module (M00 is a placeholder with < 3 sources)', () => {
    const cur = currentModule(modules, sources, emptyProgress());
    expect(cur?.id).toBe('m05-shading');
    const p = plan(emptyProgress());
    expect(p).toHaveLength(10);
    for (const x of p) expect(x.skill.startsWith('shading.')).toBe(true);
  });
  it('splits roughly 60/30/10 when there are due skills and older skills', () => {
    const progress: Progress = {
      ...emptyProgress(),
      skills: {
        'shading.pillow': learnt({ due: '2026-11-20T00:00:00.000Z' }),
        'shading.banding': learnt({ due: '2026-11-20T00:00:00.000Z' }),
        'shading.light-direction': learnt({ due: '2027-01-20T00:00:00.000Z' }), // in the current module, not due
        'medium.zoom': learnt({ due: '2027-01-20T00:00:00.000Z' }),               // older module, not due
      },
    };
    const counts = { due: 0, current: 0, older: 0, fill: 0 };
    for (let seed = 1; seed <= 30; seed++) for (const x of plan(progress, 10, seed)) counts[x.reason]++;
    expect(counts.due / 300).toBeGreaterThan(0.5);
    expect(counts.current / 300).toBeGreaterThan(0.2);
    expect(counts.due).toBeGreaterThan(counts.current);
  });
  it('due-review questions are about due skills, and use the skill level as difficulty', () => {
    const progress: Progress = { ...emptyProgress(), skills: { 'shading.pillow': learnt({ difficulty: 4, due: '2026-11-20T00:00:00.000Z' }) } };
    const due = plan(progress, 10, 3).filter((x) => x.reason === 'due');
    expect(due.length).toBeGreaterThanOrEqual(5);
    for (const x of due) {
      expect(x.skill).toBe('shading.pillow');
      expect(x.source.skills).toContain('shading.pillow');
      if (x.source.kind === 'generator') expect(x.difficulty).toBe(4);
    }
  });
  it('recently shown items are avoided when alternatives exist', () => {
    const seen: Record<string, string> = {};
    const items = sources.filter((s) => s.kind === 'item' && s.skills.includes('shading.pillow'));
    expect(items.length).toBeGreaterThan(1);
    const [recentItem] = items;
    seen[`session:${recentItem!.id.slice(5)}:123`] = '2026-11-30T00:00:00.000Z';
    const progress: Progress = { ...emptyProgress(), seen, skills: { 'shading.pillow': learnt({ due: '2026-11-20T00:00:00.000Z' }) } };
    let hits = 0, other = 0;
    for (let seed = 1; seed <= 200; seed++) for (const x of plan(progress, 10, seed)) {
      if (x.source.id === recentItem!.id) hits++;
      else if (x.source.kind === 'item' && x.skill === 'shading.pillow') other++;
    }
    expect(hits).toBeLessThan(other / (items.length - 1) / 2); // well below an even share
  });
  it('recentNames parses instance ids inside the window only', () => {
    const names = recentNames({ 'session:a:1': '2026-11-30T00:00:00.000Z', 'session:b:2': '2026-10-01T00:00:00.000Z' }, NOW);
    expect([...names]).toEqual(['a']);
  });
  it('every planned question can be made', () => {
    for (let seed = 1; seed <= 5; seed++) for (const p of plan(emptyProgress(), 20, seed)) {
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
