import { describe, expect, it } from 'vitest';
import { attemptsFromJson, attemptsToJson, type Attempt } from '../src/exercises/attempts';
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
