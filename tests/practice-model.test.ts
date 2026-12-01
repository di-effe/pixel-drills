import { describe, expect, it } from 'vitest';
import { generators } from '../src/core/registry';
import '../src/generators';
import { humanize, levelPool, LEVELS, summaryText } from '../src/ui/practice-model';

describe('practice model', () => {
  it('humanize turns ids into readable names', () => {
    expect(humanize('light-direction')).toBe('Light direction');
    expect(humanize('aa_pick-correct')).toBe('Aa pick correct');
    expect(humanize('x')).toBe('X');
    for (const id of generators.ids()) expect(humanize(id)).toMatch(/^[A-Z]/);
  });
  it('has five levels, numbered 1 to 5, each with a name and a hint', () => {
    expect(LEVELS.map((l) => l.n)).toEqual([1, 2, 3, 4, 5]);
    for (const l of LEVELS) { expect(l.name).toBeTruthy(); expect(l.hint.length).toBeGreaterThan(5); }
  });
  it('summaryText handles empty and rounds the percentage', () => {
    expect(summaryText(0, 0)).toBe('No questions answered yet.');
    expect(summaryText(7, 9)).toBe('7 of 9 right (78%)');
    expect(summaryText(1, 3)).toBe('1 of 3 right (33%)');
  });
  it('levelPool keeps generators and items within one step of the level, with a fallback', () => {
    const src = [{ id: 'g', kind: 'generator' as const }, { id: 'i1', kind: 'item' as const, difficulty: 1 }, { id: 'i3', kind: 'item' as const, difficulty: 3 }, { id: 'i5', kind: 'item' as const, difficulty: 5 }];
    expect(levelPool(src, 4).map((s) => s.id)).toEqual(['g', 'i3', 'i5']);
    expect(levelPool(src, 2).map((s) => s.id)).toEqual(['g', 'i1', 'i3']);
    const onlyItems = [{ kind: 'item' as const, difficulty: 1 }];
    expect(levelPool(onlyItems, 5)).toEqual(onlyItems); // nothing fits: use them all
  });
});
