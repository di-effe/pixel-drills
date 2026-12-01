import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { emptyProgress, ProgressSchema } from '../src/core/progress';
import { bossVerdict, planBoss } from '../src/session/boss';
import type { QuestionSource } from '../src/session/sources';

const src = (id: string, kind: 'item' | 'generator', skills: string[]): QuestionSource =>
  ({ id, kind, skills, make: () => { throw new Error('unused'); } });

describe('planBoss', () => {
  const sources = [
    ...['a', 'b', 'c'].map((n) => src(`item:a-${n}`, 'item', ['m.a'])),
    ...['a', 'b'].map((n) => src(`item:b-${n}`, 'item', ['m.b'])),
    src('gen:g', 'generator', ['m.b']),
    src('item:other', 'item', ['x.y']),
  ];
  it('uses only the module skills, covers each, never repeats an item', () => {
    const plan = planBoss(sources, ['m.a', 'm.b', 'm.none'], 8, createRng(3));
    expect(plan).toHaveLength(8);
    expect(plan.some((p) => p.source.id === 'item:other')).toBe(false);
    expect(new Set(plan.map((p) => p.skill))).toEqual(new Set(['m.a', 'm.b']));
    const items = plan.filter((p) => p.source.kind === 'item').map((p) => p.source.id);
    expect(new Set(items).size).toBe(items.length);
  });
  it('is deterministic for a seed and returns fewer when the module runs dry', () => {
    expect(planBoss(sources, ['m.a'], 10, createRng(1)).map((p) => p.seed)).toEqual(planBoss(sources, ['m.a'], 10, createRng(1)).map((p) => p.seed));
    expect(planBoss(sources, ['m.a'], 10, createRng(1))).toHaveLength(3);
  });
});

describe('bossVerdict', () => {
  const sum = (score: number) => ({ total: 10, correct: 0, score, accuracy: 0, totalMs: 0, skills: [] });
  it('passes at the mark and counts unanswered as wrong', () => {
    expect(bossVerdict(sum(8), 10, 0.8).passed).toBe(true);
    expect(bossVerdict(sum(7.5), 10, 0.8).passed).toBe(false);
    expect(bossVerdict(sum(8), 20, 0.8).passed).toBe(false);
  });
});

describe('progress.bosses', () => {
  it('defaults to empty for older exports', () => {
    const { bosses: _drop, ...old } = emptyProgress();
    expect(ProgressSchema.parse(old).bosses).toEqual({});
  });
});
