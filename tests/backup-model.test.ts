import { describe, expect, it } from 'vitest';
import { emptyProgress } from '../src/core/progress';
import { newSkill } from '../src/srs/mastery';
import { backupAge, describeProgress } from '../src/ui/backup-model';

const NOW = new Date('2026-12-10T12:00:00Z');

describe('describeProgress', () => {
  it('summarises an empty and a used progress, with singular and plural', () => {
    expect(describeProgress(emptyProgress())).toBe('0 skills practised, 0-day streak, 0 boss records, 0 lessons read');
    const p = { ...emptyProgress(), skills: { a: { ...newSkill(), answers: 3 }, b: { ...newSkill(), answers: 0 } }, streak: { count: 4 }, bosses: { m01: { best: 0.9 } }, read: { 'm01-lines/lessons/01-runs.md': '2026-12-01T10:00:00Z' } };
    expect(describeProgress(p)).toBe('1 skill practised, 4-day streak, 1 boss record, 1 lesson read');
  });
});

describe('backupAge', () => {
  it('says never for missing or bad dates, and marks them stale', () => {
    for (const v of [null, undefined, '', 'nonsense']) expect(backupAge(v, NOW)).toEqual({ text: 'never', stale: true });
  });
  it('today, yesterday, N days ago; stale from 14 days', () => {
    expect(backupAge('2026-12-10T08:00:00Z', NOW)).toEqual({ text: 'today', stale: false });
    expect(backupAge('2026-12-09T08:00:00Z', NOW)).toEqual({ text: 'yesterday', stale: false });
    expect(backupAge('2026-12-04T08:00:00Z', NOW)).toEqual({ text: '6 days ago', stale: false });
    expect(backupAge('2026-11-20T08:00:00Z', NOW)).toEqual({ text: '20 days ago', stale: true });
  });
});
