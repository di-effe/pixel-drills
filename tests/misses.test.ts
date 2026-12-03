import { describe, expect, it } from 'vitest';
import { emptyProgress, exportProgress, importProgress, type Progress } from '../src/core/progress';
import { allSources } from '../src/session/sources';
import { rebuildMiss } from '../src/session/rebuild';
import { recordSession } from '../src/srs/record';
import { MISS_CAP, missKey, sourceIdOf, withMiss, withoutMiss, withoutMissesOfSkills } from '../src/srs/misses';
import { resetModule } from '../src/ui/dashboard-model';
import type { Difficulty, QuestionInstance } from '../src/core/types';

const now = new Date('2026-12-03T12:00:00Z');
const sources = allSources();

describe('misses: a stored miss rebuilds the exact question', () => {
  it('for every source, a few seeds and difficulties', () => {
    const bad: string[] = [];
    for (const src of sources) {
      const levels: Difficulty[] = src.kind === 'item' ? [3] : [1, 3, 5];
      for (const d of levels) for (const seed of [7, 12345, 987654]) {
        const q = src.make(seed, d);
        const p = withMiss(emptyProgress(), q, now, 'session');
        const m = p.misses[0];
        if (!m) { bad.push(`${src.id}: no miss stored (provenance incomplete)`); continue; }
        if (m.sourceId !== src.id) bad.push(`${src.id}: source id ${m.sourceId}`);
        const again = rebuildMiss(m, sources);
        try { expect(again?.prompt).toBe(q.prompt); expect(again?.payload).toEqual(q.payload); expect(again?.answer).toEqual(q.answer); }
        catch { bad.push(`${src.id} seed ${seed} difficulty ${d} (question says ${q.difficulty}): rebuilt question differs`); }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });
});

const fake = (over: Partial<QuestionInstance> = {}): QuestionInstance => ({
  id: 'session:item:x:1', skill: ['lines.runs'], type: 'mcq', difficulty: 2, prompt: 'p', payload: {}, answer: 'a',
  explain: { correct: 'c' }, provenance: { seed: 1, params: { itemId: 'x' } }, ...over,
});

describe('misses: list rules', () => {
  it('finds the source in the provenance, not in the context-dependent id', () => {
    expect(sourceIdOf(fake())).toBe('item:x');
    expect(sourceIdOf(fake({ provenance: { generatorId: 'g', seed: 3 } }))).toBe('gen:g');
    expect(sourceIdOf(fake({ provenance: { seed: 3 } }))).toBeUndefined();
  });
  it('skips a question that cannot be rebuilt', () => {
    const p = emptyProgress();
    expect(withMiss(p, fake({ provenance: { params: { itemId: 'x' } } }), now, 'practice')).toBe(p);
  });
  it('newest first; the same question moves up and counts', () => {
    let p = withMiss(emptyProgress(), fake(), now, 'session');
    p = withMiss(p, fake({ provenance: { seed: 2, params: { itemId: 'x' } } }), now, 'practice');
    p = withMiss(p, fake(), new Date(now.getTime() + 1000), 'practice'); // the same question again, from Practice (its id would differ)
    expect(p.misses.map((m) => m.seed)).toEqual([1, 2]);
    expect(p.misses[0]).toMatchObject({ count: 2, context: 'practice' });
  });
  it('keeps at most MISS_CAP, dropping the oldest', () => {
    let p = emptyProgress();
    for (let i = 0; i < MISS_CAP + 5; i++) p = withMiss(p, fake({ provenance: { seed: i, params: { itemId: 'x' } } }), now, 'session');
    expect(p.misses).toHaveLength(MISS_CAP);
    expect(p.misses[0]!.seed).toBe(MISS_CAP + 4);
    expect(p.misses.some((m) => m.seed === 0)).toBe(false);
  });
  it('withoutMiss removes just that one', () => {
    let p = withMiss(emptyProgress(), fake(), now, 'session');
    p = withMiss(p, fake({ provenance: { seed: 2, params: { itemId: 'x' } } }), now, 'session');
    expect(withoutMiss(p, p.misses[1]!).misses.map((m) => missKey(m))).toEqual([missKey(p.misses[0]!)]);
  });
  it('two misses in a row both persist when each save reads the latest progress (Practice)', () => {
    let current: Progress = emptyProgress();
    const save = (p: Progress): void => { current = p; };
    save(withMiss(current, fake(), now, 'practice'));
    save(withMiss(current, fake({ provenance: { seed: 2, params: { itemId: 'x' } } }), now, 'practice'));
    expect(current.misses).toHaveLength(2);
  });
  it('resetting a module drops the misses that only trained its skills', () => {
    let p = withMiss(emptyProgress(), fake(), now, 'session');
    p = withMiss(p, fake({ skill: ['lines.runs', 'shading.pillow'], provenance: { seed: 5, params: { itemId: 'y' } } }), now, 'session');
    expect(withoutMissesOfSkills(p, ['lines.runs']).misses).toHaveLength(1);
    expect(resetModule(p, ['lines.runs', 'lines.jaggies']).misses).toHaveLength(1);
  });
});

describe('misses: recording', () => {
  it('recordSession keeps wrong first answers only, with the context', () => {
    const right = fake({ provenance: { seed: 10, params: { itemId: 'a' } } }), wrong = fake({ provenance: { seed: 11, params: { itemId: 'b' } } });
    const p = recordSession(emptyProgress(), [
      { question: right, correct: true, hintUsed: false, ms: 1000 },
      { question: wrong, correct: false, hintUsed: false, ms: 1000 },
    ], now, undefined, 'boss');
    expect(p.misses).toHaveLength(1);
    expect(p.misses[0]).toMatchObject({ sourceId: 'item:b', seed: 11, context: 'boss' });
  });
  it('an old export without misses imports with an empty list', () => {
    const old = JSON.parse(exportProgress(emptyProgress())) as Record<string, unknown>;
    delete old.misses;
    const r = importProgress(JSON.stringify(old));
    expect(r.ok && r.progress.misses).toEqual([]);
  });
});
