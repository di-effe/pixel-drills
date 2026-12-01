import { describe, expect, it } from 'vitest';
import { bundledLessons, bundledModules } from '../src/core/content-bundle';
import { createRng } from '../src/core/rng';
import '../src/generators';
import { pickFresh, pickVariety, type Pickable } from '../src/session/variety';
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
  it('walks through every authored item before repeating one, and never repeats the last source', () => {
    const pool = items(6); const used = new Set<string>(); const rng = createRng(5); let last: string | undefined;
    const first = Array.from({ length: 6 }, () => { const p = pickFresh(pool, used, last, rng); last = p.id; return p.id; });
    expect(new Set(first).size).toBe(6);
    const next = pickFresh(pool, used, last, rng); // all seen: starts over, but not the last one
    expect(next.id).not.toBe(last);
  });
  it('generators repeat freely (new seeds), but not back to back when there is a choice', () => {
    const pool = [...gens(3)]; const used = new Set<string>(); const rng = createRng(2); let last: string | undefined;
    for (let i = 0; i < 100; i++) { const p = pickFresh(pool, used, last, rng); expect(p.id).not.toBe(last); last = p.id; }
    expect(used.size).toBe(0);
  });
  it('a single-source pool still returns something', () => {
    expect(pickFresh(gens(1), new Set(), 'g0', createRng(1)).id).toBe('g0');
  });
});
