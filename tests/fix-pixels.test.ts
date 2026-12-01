import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators, questionTypes } from '../src/core/registry';
import '../src/generators';
import '../src/questions';
import { gradeEdit, type FixPixelsAnswer, type FixPixelsPayload } from '../src/questions/fix-pixels';
import { buildLineOrThrow } from '../src/render/lines';
import { createEditor, pathBetween, redo, reset, setCell, stroke, toImage, undo } from '../src/ui/mini-editor-model';

const make = (seed: number, difficulty = 3) => generators.get('fix-line')(createRng(seed), { seed, difficulty }, { source: 'test' });
const def = questionTypes.get('fix-pixels');

describe('mini editor model', () => {
  const pal = ['#ffffff', '#ff0000'];
  it('paints, erases, ignores out-of-grid and no-op edits (no undo step for those)', () => {
    const s = createEditor(4, 4, pal);
    expect(setCell(s, 1, 1, 1)).toBe(true);
    expect(setCell(s, 1, 1, 1)).toBe(false);
    expect(setCell(s, 9, 9, 1)).toBe(false);
    expect(setCell(s, 0, 0, 3)).toBe(false); // not in the palette
    expect(s.undo).toHaveLength(1);
    expect(setCell(s, 1, 1, 0)).toBe(true);
    expect(s.cells.every((c) => c === 0)).toBe(true);
  });
  it('undo and redo restore snapshots; a new edit clears redo', () => {
    const s = createEditor(3, 3, pal);
    setCell(s, 0, 0, 1); setCell(s, 1, 0, 2);
    expect(undo(s)).toBe(true);
    expect(s.cells[1]).toBe(0);
    expect(redo(s)).toBe(true);
    expect(s.cells[1]).toBe(2);
    undo(s); setCell(s, 2, 2, 1);
    expect(redo(s)).toBe(false);
    expect(undo(createEditor(3, 3, pal))).toBe(false);
  });
  it('a stroke is one undo step and leaves no gaps', () => {
    const s = createEditor(8, 8, pal);
    expect(pathBetween(0, 0, 5, 2).length).toBe(6);
    stroke(s, [0, 0], [5, 2], 1);
    expect(s.cells.filter(Boolean)).toHaveLength(6);
    undo(s);
    expect(s.cells.every((c) => c === 0)).toBe(true);
  });
  it('reset returns to the start as an undoable step; toImage makes empty cells transparent', () => {
    const start = [0, 1, 0, 0];
    const s = createEditor(2, 2, pal, start);
    setCell(s, 0, 0, 2);
    expect(reset(s, start)).toBe(true);
    expect(s.cells).toEqual(start);
    undo(s);
    expect(s.cells[0]).toBe(2);
    const img = toImage(s);
    expect(img.get(1, 0).a).toBe(255);
    expect(img.get(0, 1).a).toBe(0);
  });
  it('rejects bad grids', () => {
    expect(() => createEditor(40, 4, pal)).toThrow();
    expect(() => createEditor(2, 2, pal, [0, 0, 0])).toThrow();
    expect(() => createEditor(2, 2, pal, [0, 0, 0, 5])).toThrow();
  });
});

describe('buildLine clean repair', () => {
  it('every flaw has a known repair with the same size', () => {
    for (let s = 1; s <= 100; s++) {
      for (const flaw of ['long', 'short', 'double'] as const) {
        const l = buildLineOrThrow(createRng(s), { length: 20, ratio: 3, flaw, exactLength: true });
        expect(l.clean.length, `${flaw} ${s}`).toBeGreaterThan(0);
        if (flaw === 'double') expect(l.clean.length).toBe(l.pixels.length - 1);
      }
    }
  });
});

describe('fix-line', () => {
  it('is deterministic for a fixed seed', () => expect(make(5)).toEqual(make(5)));
  it('is unchanged -> fails; the known clean line -> passes; deleting it -> fails', () => {
    for (let s = 1; s <= 300; s++) {
      const q = make(s, 1 + (s % 5));
      const p = q.payload as FixPixelsPayload;
      expect(def.check(q, p.cells), `unchanged ${s}`).toBe(false);
      expect(gradeEdit(q, p.cells).kinds, `kinds ${s}`).toContain('unchanged');
      expect(def.check(q, new Array(p.cells.length).fill(0)), `empty ${s}`).toBe(false);
      expect(gradeEdit(q, new Array(p.cells.length).fill(0)).kinds).toContain('empty');
    }
  });
  it('the known repair passes at every difficulty', () => {
    for (let s = 1; s <= 300; s++) {
      const q = make(s, 1 + (s % 5));
      expect(def.check(q, (q.answer as FixPixelsAnswer).solution), `seed ${s}`).toBe(true);
    }
  });
  it('explains every outcome and has a hint', () => {
    const q = make(2);
    expect(Object.keys(q.explain.perOption!).sort()).toEqual(['double', 'empty', 'jaggy', 'other', 'unchanged']);
    expect(q.hint).toBeTruthy();
    expect((q.answer as FixPixelsAnswer).checks.length).toBeGreaterThan(0);
  });
  it('produces >= 1,000 distinct drawings over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify((make(s, 1 + (s % 5)).payload as FixPixelsPayload).cells) + (make(s, 1 + (s % 5)).payload as FixPixelsPayload).palette[0]);
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});


describe('fix-orphans', () => {
  const mk = (seed: number, difficulty = 3) => generators.get('fix-orphans')(createRng(seed), { seed, difficulty }, { source: 'test' });
  it('is deterministic for a fixed seed', () => expect(mk(5)).toEqual(mk(5)));
  it('unchanged / erased fail, the known repair passes, removing all accent fails', () => {
    for (let s = 1; s <= 200; s++) {
      const q = mk(s, 1 + (s % 5)), p = q.payload as FixPixelsPayload, a = q.answer as FixPixelsAnswer;
      expect(def.check(q, p.cells), `unchanged ${s}`).toBe(false);
      expect(def.check(q, a.solution), `solution ${s}`).toBe(true);
      expect(gradeEdit(q, new Array(p.cells.length).fill(0)).kinds).toContain('empty');
      expect(def.check(q, new Array(p.cells.length).fill(1)), `flat ${s}`).toBe(false);
    }
  });
  it('joining every orphan to a neighbour also clears the orphan check', () => {
    const q = mk(3, 1), p = q.payload as FixPixelsPayload, sol = (q.answer as FixPixelsAnswer).solution!;
    const joined = p.cells.slice();
    p.cells.forEach((c, i) => { if (c === 2 && sol[i] === 1) joined[i + 1] = 2; }); // give every stray a right-hand neighbour
    expect(gradeEdit(q, joined).kinds.includes('orphan')).toBe(false);
    const one = p.cells.slice(); one[p.cells.findIndex((c, i) => c === 2 && sol[i] === 1) + 1] = 2;
    expect(gradeEdit(q, one).kinds).toContain('orphan'); // the other stray is still there
  });
  it('explains every outcome and has a hint', () => {
    const q = mk(2);
    expect(Object.keys(q.explain.perOption!).sort()).toEqual(['empty', 'orphan', 'other', 'unchanged']);
    expect(q.hint).toBeTruthy();
  });
  it('produces >= 1,000 distinct drawings over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) { const p = mk(s, 1 + (s % 5)).payload as FixPixelsPayload; seen.add(JSON.stringify(p.cells) + p.palette[0]); }
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
