import { describe, expect, it } from 'vitest';
import { bundledLessons, bundledModules } from '../src/core/content-bundle';
import { createRng } from '../src/core/rng';
import '../src/generators';
import type { QuestionInstance } from '../src/core/types';
import { makeDistinct, pickFresh, pickVariety, type Pickable } from '../src/session/variety';
import { allSources } from '../src/session/sources';

const items = (n: number): Pickable[] => Array.from({ length: n }, (_, i) => ({ id: `i${i}`, kind: 'item' as const }));
const gens = (n: number): Pickable[] => Array.from({ length: n }, (_, i) => ({ id: `g${i}`, kind: 'generator' as const }));

describe('pickVariety', () => {
  it('never repeats a source when the pool is big enough', () => {
    for (let s = 1; s <= 300; s++) {
      const picks = pickVariety([...items(10), ...gens(3)], 5, createRng(s));
      expect(new Set(picks.map((p) => p.id)).size, `seed ${s}`).toBe(5);
    }
  });
  it('fills a small pool with generators only, never the same one twice in a row, and never repeats an item', () => {
    for (let s = 1; s <= 300; s++) {
      const picks = pickVariety([...items(2), ...gens(2)], 5, createRng(s));
      expect(picks).toHaveLength(5);
      const it = picks.filter((p) => p.kind === 'item').map((p) => p.id);
      expect(new Set(it).size).toBe(it.length);
      for (let i = 1; i < picks.length; i++) expect(picks[i]!.id, `seed ${s} position ${i}`).not.toBe(picks[i - 1]!.id);
    }
  });
  it('returns fewer picks when there are only items and not enough of them', () => {
    expect(pickVariety(items(3), 5, createRng(1))).toHaveLength(3);
    expect(pickVariety([], 5, createRng(1))).toEqual([]);
  });
  it('a lesson quiz on the real content never shows the same source twice', () => {
    let lessons = 0;
    for (const l of bundledLessons()) {
      const mod = bundledModules().find((m) => m.def.id === l.moduleId)!;
      const skills = mod.def.skills.filter((k) => k.lesson?.split('#')[0] === l.path).map((k) => k.id);
      const pool = skills.length ? allSources().filter((s) => s.skills.some((k) => skills.includes(k))) : [];
      if (!pool.length) continue;
      lessons++;
      for (let s = 1; s <= 40; s++) {
        const picks = pickVariety(pool, 5, createRng(s));
        const itemIds = picks.filter((p) => p.kind === 'item').map((p) => p.id);
        expect(new Set(itemIds).size, `${l.path} seed ${s}`).toBe(itemIds.length);
        if (pool.length >= 5) expect(new Set(picks.map((p) => p.id)).size, `${l.path} seed ${s}`).toBe(5);
      }
    }
    expect(lessons).toBeGreaterThan(20);
  });
});

describe('pickFresh', () => {
  it('uses every source once before any is used again, and never the last one twice in a row', () => {
    const pool = [...items(6), ...gens(3)]; const counts = new Map<string, number>(); const rng = createRng(5); let last: string | undefined;
    const first = Array.from({ length: 9 }, () => { const p = pickFresh(pool, counts, last, rng); last = p.id; return p.id; });
    expect(new Set(first).size).toBe(9);                          // all nine, no repeat yet
    const next = pickFresh(pool, counts, last, rng);              // a second round starts, but not with the last one
    expect(next.id).not.toBe(last);
    for (const c of counts.values()) expect(c).toBeLessThanOrEqual(2);
  });
  it('a generator with few variants cannot come round twice early (the "Draw a 2:1 line" repeat)', () => {
    for (let s = 1; s <= 200; s++) {
      const pool = [...items(30), ...gens(8)]; const counts = new Map<string, number>(); const rng = createRng(s); let last: string | undefined;
      const ids = Array.from({ length: 20 }, () => { const p = pickFresh(pool, counts, last, rng); last = p.id; return p.id; });
      expect(new Set(ids).size, `seed ${s}`).toBe(20);
    }
  });
  it('a single-source pool still returns something', () => {
    expect(pickFresh(gens(1), new Map(), 'g0', createRng(1)).id).toBe('g0');
  });
});

describe('makeDistinct', () => {
  const draw = (prompt: string): QuestionInstance => ({ type: 'draw-to-spec', prompt }) as unknown as QuestionInstance;
  const pic = (prompt: string): QuestionInstance => ({ type: 'dir-ring', prompt }) as unknown as QuestionInstance;
  it('retries a draw task that was already shown, and accepts the repeat when no other variant exists', () => {
    const seen = new Set<string>();
    const make = (sd: number): QuestionInstance => draw(`Draw a ${2 + (sd % 3)}:1 line`);
    const prompts = Array.from({ length: 3 }, (_, i) => makeDistinct(make, 3 + i * 7, seen).prompt);
    expect(new Set(prompts).size).toBe(3);                          // three variants exist: all three come out different
    expect(makeDistinct(make, 3, seen).prompt).toMatch(/Draw a/);   // a fourth: only repeats are left, still returns one
  });
  it('never retries picture questions (their picture is what differs)', () => {
    let calls = 0; const seen = new Set<string>();
    makeDistinct(() => { calls++; return pic('Where is the light coming from?'); }, 1, seen);
    makeDistinct(() => { calls++; return pic('Where is the light coming from?'); }, 2, seen);
    expect(calls).toBe(2);
  });
  it('on the real Lines practice pool, 12 drills never show the same draw task twice', () => {
    const mod = bundledModules().find((m) => m.def.id === 'm01-lines')!;
    const ids = new Set(mod.def.skills.map((k) => k.id));
    const pool = allSources().filter((src) => src.skills.some((k) => ids.has(k)));
    for (let s = 1; s <= 60; s++) {
      const rng = createRng(s); const counts = new Map<string, number>(); const seen = new Set<string>(); let last: string | undefined; const draws: string[] = [];
      for (let i = 0; i < 12; i++) {
        const src = pickFresh(pool, counts, last, rng); last = src.id;
        const q = makeDistinct((sd) => src.make(sd, 3), 1000 * s + i, seen);
        if (q.type === 'draw-to-spec') draws.push(q.prompt);
      }
      expect(new Set(draws).size, `seed ${s}: ${draws.join(' / ')}`).toBe(draws.length);
    }
  });
});
