import { describe, expect, it } from 'vitest';
import { bundledExercises, bundledModules } from '../src/core/content-bundle';
import { briefTeaser, colourText, exerciseIndex, exerciseNeighbours, nextExercise, passedCount, summariseAttempts } from '../src/ui/exercises-model';

describe('briefTeaser / colourText', () => {
  it('first sentence as plain text, cut with an ellipsis when long', () => {
    expect(briefTeaser('Draw **one** straight line. Every run is 2 px.')).toBe('Draw one straight line.');
    expect(briefTeaser('No full stop here')).toBe('No full stop here');
    const long = briefTeaser(`${'word '.repeat(60)}end.`, 50);
    expect(long.endsWith('…')).toBe(true);
    expect(long.length).toBeLessThanOrEqual(51);
  });
  it('describes the palette rule', () => {
    expect(colourText('any, max 1 colour')).toBe('1 colour');
    expect(colourText('any, max 6 colours')).toBe('up to 6 colours');
    expect(colourText('content/palettes/x.yaml')).toBe('fixed palette');
    expect(colourText('content/palettes/x.yaml#red')).toBe('fixed palette');
    expect(colourText(undefined)).toBe('any colours');
  });
});

describe('summariseAttempts', () => {
  it('counts attempts, keeps the best ratio, and passes only when every check passed', () => {
    const st = summariseAttempts([
      { exerciseId: 'a', passed: 1, total: 4 }, { exerciseId: 'a', passed: 3, total: 4 }, { exerciseId: 'a', passed: 2, total: 4 },
      { exerciseId: 'b', passed: 4, total: 4 }, { exerciseId: 'c', passed: 0, total: 0 },
    ]);
    expect(st.get('a')).toEqual({ attempts: 3, bestPassed: 3, bestTotal: 4, passed: false });
    expect(st.get('b')).toMatchObject({ passed: true, bestPassed: 4 });
    expect(st.get('c')).toMatchObject({ passed: false, attempts: 1 }); // total 0 never counts as passed
    expect(st.has('zzz')).toBe(false);
  });
});

describe('exerciseIndex on the real content', () => {
  const index = exerciseIndex(bundledModules(), bundledExercises());
  it('has every exercise once, in course order, with the first Setup sprite first and each boss after its topic exercises', () => {
    expect(index.length).toBe(bundledExercises().length);
    expect(new Set(index.map((e) => e.id)).size).toBe(index.length);
    expect(index[0]!.id).toBe('setup-first-sprite');
    for (const m of bundledModules()) {
      const own = index.filter((e) => e.moduleId === m.def.id);
      const firstBoss = own.findIndex((e) => e.boss);
      if (firstBoss >= 0) expect(own.slice(firstBoss).every((e) => e.boss)).toBe(true);
    }
    for (const e of index) { expect(e.teaser.length).toBeGreaterThan(5); expect(e.w).toBeGreaterThan(0); }
  });
  it('next exercise skips passed ones and leaves bosses for last; neighbours follow the order', () => {
    expect(nextExercise(index, new Map())?.id).toBe(index[0]!.id);
    const st = summariseAttempts([{ exerciseId: index[0]!.id, passed: 3, total: 3 }]);
    expect(passedCount(index, st)).toBe(1);
    expect(nextExercise(index, st)?.id).toBe(index[1]!.id);
    const allButBoss = summariseAttempts(index.filter((e) => !e.boss).map((e) => ({ exerciseId: e.id, passed: 1, total: 1 })));
    expect(nextExercise(index, allButBoss)?.boss).toBe(true);
    expect(nextExercise(index, summariseAttempts(index.map((e) => ({ exerciseId: e.id, passed: 1, total: 1 }))))).toBeUndefined();
    expect(exerciseNeighbours(index, index[0]!.id).prev).toBeUndefined();
    expect(exerciseNeighbours(index, index[1]!.id).prev?.id).toBe(index[0]!.id);
    expect(exerciseNeighbours(index, 'nope')).toEqual({});
  });
});
