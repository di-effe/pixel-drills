import { describe, expect, it } from 'vitest';
import { attemptsFromJson, attemptsToJson, createAttemptStore, mergeAttempts, rubricLines, type Attempt } from '../src/exercises/attempts';
import { describeCheck } from '../src/exercises/describe';
import { loadContent } from '../src/core/content';

const a: Attempt = { id: 'x', exerciseId: 'shade-one-sphere', at: '2026-12-01T10:00:00Z', png: 'data:image/png;base64,AAAA', passed: 3, total: 5, rubric: [true, undefined], feedback: 'nice' };

describe('portfolio JSON', () => {
  it('round-trips and drops malformed entries', () => {
    const r = attemptsFromJson(attemptsToJson([a, { ...a, id: 'y' }]));
    expect(r.ok && r.attempts.length).toBe(2);
    const bad = attemptsFromJson(JSON.stringify({ version: 1, attempts: [a, { id: 'z' }, { ...a, id: 'w', png: 'http://evil' }] }));
    expect(bad.ok && bad.attempts.map((x) => x.id)).toEqual(['x']);
  });
  it('rejects other JSON', () => {
    expect(attemptsFromJson('{"version":2}').ok).toBe(false);
    expect(attemptsFromJson('nope').ok).toBe(false);
  });
});

describe('describeCheck', () => {
  it('gives a readable line for every check in every exercise', () => {
    for (const m of loadContent('.').modules) for (const { exercise } of m.exercises) for (const c of exercise.autoChecks) {
      const t = describeCheck(c, exercise);
      expect(t.length).toBeGreaterThan(10);
      expect(t).not.toMatch(/undefined|NaN|\[object/);
    }
  });
});

const memory = () => {
  const m = new Map<string, Attempt>();
  return createAttemptStore({ put: async (x) => { m.set(x.id, x); }, getAll: async () => [...m.values()], delete: async (id) => { m.delete(id); } });
};

describe('attempt store', () => {
  it('lists newest first, filters by exercise, limits latest', async () => {
    const s = memory();
    await s.put({ ...a, id: '1', at: '2026-01-01T00:00:00Z' });
    await s.put({ ...a, id: '2', at: '2026-03-01T00:00:00Z', exerciseId: 'other' });
    await s.put({ ...a, id: '3', at: '2026-02-01T00:00:00Z' });
    expect((await s.all()).map((x) => x.id)).toEqual(['2', '3', '1']);
    expect((await s.forExercise(a.exerciseId)).map((x) => x.id)).toEqual(['3', '1']);
    expect((await s.latest(1)).map((x) => x.id)).toEqual(['2']);
    await s.remove('2');
    expect((await s.all()).length).toBe(2);
  });
  it('import adds new attempts and replaces same ids', async () => {
    const s = memory();
    await s.put(a);
    const r = await s.importAll([{ ...a, feedback: 'edited' }, { ...a, id: 'new' }]);
    expect(r).toEqual({ added: 1, replaced: 1 });
    expect((await s.all()).find((x) => x.id === 'x')?.feedback).toBe('edited');
  });
  it('mergeAttempts is newest first', () => {
    expect(mergeAttempts([{ ...a, id: 'o', at: '2025-01-01' }], [{ ...a, id: 'n', at: '2026-01-01' }]).map((x) => x.id)).toEqual(['n', 'o']);
  });
});

describe('rubricLines', () => {
  it('shows yes, no and unanswered', () => {
    expect(rubricLines(['A', 'B', 'C'], [true, false])).toEqual(['✓ yes: A', '✗ no: B', '? not answered: C']);
  });
});
