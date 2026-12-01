import { describe, expect, it } from 'vitest';
import { emptyProgress, ProgressSchema } from '../src/core/progress';
import type { Difficulty } from '../src/core/types';
import { applyAnswer, applySessionEnd, credit, isMastered, newSkill, PAR_MS, status, type Answer } from '../src/srs/mastery';
import { bumpStreak, localDay, recordSession } from '../src/srs/record';

const ans = (o: Partial<Answer> = {}): Answer => ({ correct: true, hintUsed: false, difficulty: 3 as Difficulty, ms: 4000, sessionId: 's1', ...o });
const NOW = new Date('2026-12-01T10:00:00');

describe('mastery', () => {
  it('rises with correct answers and falls with wrong ones, always within 0..1', () => {
    let s = newSkill();
    for (let i = 0; i < 40; i++) s = applyAnswer(s, ans({ difficulty: 5 }));
    expect(s.mastery).toBeGreaterThan(0.9);
    expect(s.mastery).toBeLessThanOrEqual(1);
    const high = s.mastery;
    s = applyAnswer(s, ans({ correct: false, difficulty: 5 }));
    expect(s.mastery).toBeLessThan(high);
    for (let i = 0; i < 60; i++) s = applyAnswer(s, ans({ correct: false, difficulty: 1 }));
    expect(s.mastery).toBeGreaterThanOrEqual(0);
  });
  it('easy answers alone never reach 0.85; hard ones do', () => {
    let easy = newSkill(), hard = newSkill();
    for (let i = 0; i < 200; i++) { easy = applyAnswer(easy, ans({ difficulty: 2 })); hard = applyAnswer(hard, ans({ difficulty: 4 })); }
    expect(easy.mastery).toBeLessThan(0.85);
    expect(hard.mastery).toBeGreaterThanOrEqual(0.85);
  });
  it('a hint or a slow answer earns less credit', () => {
    expect(credit({ hintUsed: false, ms: 1000 })).toBe(1);
    expect(credit({ hintUsed: true, ms: 1000 })).toBe(0.5);
    expect(credit({ hintUsed: false, ms: PAR_MS * 3 })).toBeCloseTo(0.7);
    expect(credit({ hintUsed: false, ms: PAR_MS * 30 })).toBeCloseTo(0.7);
  });
  it('2 clean right in a row raise difficulty; 1 wrong lowers it; hints do not count toward the run', () => {
    let s = newSkill();
    s = applyAnswer(s, ans()); expect(s.difficulty).toBe(1);
    s = applyAnswer(s, ans()); expect(s.difficulty).toBe(2); expect(s.run).toBe(0);
    s = applyAnswer(s, ans({ hintUsed: true })); s = applyAnswer(s, ans({ hintUsed: true }));
    expect(s.difficulty).toBe(2);
    s = applyAnswer(s, ans({ correct: false })); expect(s.difficulty).toBe(1);
    s = applyAnswer(s, ans({ correct: false })); expect(s.difficulty).toBe(1); // floor
    let top = { ...newSkill(), difficulty: 5 };
    top = applyAnswer(applyAnswer(top, ans()), ans()); expect(top.difficulty).toBe(5); // ceiling
  });
  it('counts distinct sessions once each', () => {
    let s = newSkill();
    for (const id of ['a', 'a', 'b', 'a', 'c']) s = applyAnswer(s, ans({ sessionId: id }));
    expect(s.sessions).toEqual(['a', 'b', 'c']);
  });
  it('mastered needs mastery, volume and several sessions', () => {
    let s = newSkill();
    for (let i = 0; i < 30; i++) s = applyAnswer(s, ans({ difficulty: 5, sessionId: 'only' }));
    expect(s.mastery).toBeGreaterThan(0.85);
    expect(isMastered(s)).toBe(false); // one session
    for (const id of ['b', 'c']) s = applyAnswer(s, ans({ difficulty: 5, sessionId: id }));
    expect(isMastered(s)).toBe(true);
    expect(isMastered({ ...s, answers: 19 })).toBe(false);
  });
});

describe('Leitner scheduling', () => {
  it('a good session moves the box up and sets the due date; a bad one drops it', () => {
    let s = applySessionEnd(newSkill(), 4, 5, NOW);
    expect(s.box).toBe(1);
    expect(new Date(s.due!).getTime()).toBe(NOW.getTime() + 2 * 86_400_000);
    s = applySessionEnd(s, 3, 5, NOW); expect(s.box).toBe(1); // 60%: stay
    s = applySessionEnd({ ...s, box: 4 }, 1, 5, NOW); expect(s.box).toBe(2); // bad: down 2
    s = applySessionEnd({ ...s, box: 5 }, 5, 5, NOW); expect(s.box).toBe(5); // cap
  });
  it('status: new, due, waiting', () => {
    expect(status(undefined, NOW)).toBe('new');
    expect(status(newSkill(), NOW)).toBe('new');
    const learnt = { ...newSkill(), answers: 3 };
    expect(status({ ...learnt, due: '2026-11-30T00:00:00.000Z' }, NOW)).toBe('due');
    expect(status({ ...learnt, due: '2026-12-05T00:00:00.000Z' }, NOW)).toBe('waiting');
  });
});

describe('recordSession', () => {
  const q = (id: string, skill: string[], difficulty = 2) => ({ id, skill, difficulty }) as never;
  const a = (id: string, skill: string[], correct: boolean) => ({ question: q(id, skill), correct, hintUsed: false, ms: 3000 });
  it('updates every skill a question trains, schedules once, remembers instance ids, and is pure', () => {
    const p = emptyProgress();
    const out = recordSession(p, [a('q1', ['x', 'y'], true), a('q2', ['x'], true), a('q3', ['x'], false)], NOW, 'sess');
    expect(p.skills).toEqual({});               // input untouched
    expect(out.skills.x!.answers).toBe(3);
    expect(out.skills.y!.answers).toBe(1);
    expect(out.skills.x!.box).toBe(0);          // 2/3 = 67%: stays in box 0
    expect(out.skills.y!.box).toBe(1);          // 1/1
    expect(out.skills.x!.sessions).toEqual(['sess']);
    expect(Object.keys(out.seen).sort()).toEqual(['q1', 'q2', 'q3']);
    expect(out.streak).toEqual({ count: 1, lastDay: localDay(NOW) });
    expect(ProgressSchema.safeParse(out).success).toBe(true);
  });
  it('forgets seen ids older than 30 days', () => {
    const p = { ...emptyProgress(), seen: { old: '2026-10-01T00:00:00.000Z', recent: '2026-11-25T00:00:00.000Z' } };
    const out = recordSession(p, [a('new', ['x'], true)], NOW);
    expect(Object.keys(out.seen).sort()).toEqual(['new', 'recent']);
  });
  it('an empty session changes nothing, not even the streak', () => {
    const p = emptyProgress();
    expect(recordSession(p, [], NOW)).toEqual(p);
  });
});

describe('streak', () => {
  it('same day keeps, next day extends, a gap resets', () => {
    const day = (s: string) => new Date(`${s}T12:00:00`);
    let st = bumpStreak({ count: 0 }, day('2026-12-01')); expect(st.count).toBe(1);
    st = bumpStreak(st, day('2026-12-01')); expect(st.count).toBe(1);
    st = bumpStreak(st, day('2026-12-02')); expect(st.count).toBe(2);
    st = bumpStreak(st, day('2026-12-05')); expect(st.count).toBe(1);
  });
  it('old progress files without `run` still load', () => {
    const old = { ...emptyProgress(), skills: { a: { mastery: 0.5, answers: 3, sessions: [], difficulty: 2, box: 1 } } };
    const r = ProgressSchema.safeParse(old);
    expect(r.success && r.data.skills.a!.run).toBe(0);
  });
});

import { dueCount, moduleMap, resetModule } from '../src/ui/dashboard-model';

describe('dashboard model', () => {
  const modules = [
    { id: 'b', title: 'B', order: 2, skills: [{ id: 'b.one', title: 'B one' }] },
    { id: 'a', title: 'A', order: 1, skills: [{ id: 'a.one', title: 'A one' }, { id: 'a.two', title: 'A two' }, { id: 'a.none', title: 'No drills' }] },
  ];
  const content = new Set(['a.one', 'a.two', 'b.one']);
  const strong = { ...newSkill(), mastery: 0.9, answers: 25, sessions: ['1', '2', '3'], due: '2027-01-01T00:00:00.000Z' };
  const weak = { ...newSkill(), mastery: 0.3, answers: 4, sessions: ['1'], due: '2026-11-01T00:00:00.000Z' };
  const progress = { ...emptyProgress(), skills: { 'a.one': strong, 'a.two': weak } };
  const rows = moduleMap(modules, content, progress, NOW);

  it('orders modules, averages only skills with content, counts mastered', () => {
    expect(rows.map((r) => r.id)).toEqual(['a', 'b']);
    expect(rows[0]!.mastery).toBeCloseTo(0.6);
    expect(rows[0]!.mastered).toBe(1);
    expect(rows[1]!.mastery).toBe(0);
    expect(rows[0]!.skills.find((s) => s.id === 'a.none')!.hasContent).toBe(false);
  });
  it('a module with no content has no mastery number', () => {
    expect(moduleMap([{ id: 'x', title: 'X', order: 1, skills: [{ id: 'x.k', title: 'k' }] }], new Set(), emptyProgress(), NOW)[0]!.mastery).toBeUndefined();
  });
  it('reports statuses and the due count', () => {
    const cells = Object.fromEntries(rows.flatMap((r) => r.skills).map((s) => [s.id, s.status]));
    expect(cells).toEqual({ 'a.one': 'waiting', 'a.two': 'due', 'a.none': 'new', 'b.one': 'new' });
    expect(dueCount(rows)).toBe(1);
  });
  it('resetModule drops only that module\'s skills and keeps streak and seen', () => {
    const p = { ...progress, streak: { count: 4, lastDay: '2026-12-01' }, seen: { 'x:y:1': '2026-12-01T00:00:00.000Z' } };
    const out = resetModule(p, ['a.one']);
    expect(Object.keys(out.skills)).toEqual(['a.two']);
    expect(out.streak).toEqual(p.streak);
    expect(out.seen).toEqual(p.seen);
    expect(Object.keys(p.skills)).toHaveLength(2); // input untouched
  });
});

describe('isNewLearner', () => {
  it('is true for empty progress, false after answers, a boss attempt or a streak', async () => {
    const { isNewLearner } = await import('../src/ui/dashboard-model');
    const p = emptyProgress();
    expect(isNewLearner(p)).toBe(true);
    const answered = { ...p, skills: { 'lines.ratios': { ...newSkill(), answers: 3 } } };
    expect(isNewLearner(answered)).toBe(false);
    expect(isNewLearner({ ...p, bosses: { m01: { best: 0.5 } } })).toBe(false);
    expect(isNewLearner({ ...p, streak: { count: 1 } })).toBe(false);
  });
});

describe('text size setting', () => {
  it('defaults to normal, and an older export without it still loads', () => {
    expect(emptyProgress().settings.textSize).toBe('normal');
    const old = JSON.parse(JSON.stringify(emptyProgress())) as { settings: Record<string, unknown> };
    delete old.settings.textSize;
    const r = ProgressSchema.safeParse(old);
    expect(r.success && r.data.settings.textSize).toBe('normal');
    expect(ProgressSchema.safeParse({ ...old, settings: { ...old.settings, textSize: 'huge' } }).success).toBe(false);
  });
});
