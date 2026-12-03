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

describe('fix-line: the recipe in the prompt works', () => {
  it('jaggy: keeping the line up to the odd run and redrawing the rest with the stated rhythm passes the checks', () => {
    let tried = 0;
    for (let s = 1; s <= 300; s++) {
      const q = make(s, [3, 4, 5][s % 3]);
      const prov = q.provenance.params as { ratio: number; flaw: string };
      if (prov.flaw === 'double') continue;
      const p = q.payload as FixPixelsPayload;
      const m = /Its runs, counted from the (?:top|bottom|left|right) end, are ([\d*, ]+):/.exec(q.prompt)!;
      expect(m, `seed ${s}`).toBeTruthy();
      const runs = m[1]!.split(', ').map((t) => Number(t.replace(/\*/g, '')));
      const odd = m[1]!.split(', ').findIndex((t) => t.startsWith('**'));
      expect(odd).toBeGreaterThanOrEqual((runs.length - 1) / 2); // the part to redraw is the shorter one
      // Walk the drawn line in run order: find its first pixel (an end with one neighbour) and follow it.
      const on = new Set(p.cells.flatMap((c, i) => (c ? [i] : [])));
      const xy = (i: number) => [i % p.w, Math.floor(i / p.w)] as const;
      const nb = (i: number) => [...on].filter((j) => j !== i && Math.max(Math.abs(xy(j)[0] - xy(i)[0]), Math.abs(xy(j)[1] - xy(i)[1])) === 1);
      const ends = [...on].filter((i) => nb(i).length === 1);
      // Start from the end whose first run matches runs[0] (the prompt reads the runs from that end).
      const walk = (start: number) => { const path = [start], seen = new Set(path); for (;;) { const n = nb(path.at(-1)!).find((j) => !seen.has(j)); if (n === undefined) return path; path.push(n); seen.add(n); } };
      const runLens = (path: number[]) => { const out = [1]; for (let k = 1; k < path.length; k++) { const [ax, ay] = xy(path[k - 1]!), [bx, by] = xy(path[k]!); if (ax !== bx && ay !== by) out.push(1); else out[out.length - 1]!++; } return out; };
      // Start from the end the prompt names, and check the runs read from there match the prompt.
      const fromEnd = /counted from the (\w+) end/.exec(q.prompt)![1]!;
      const score = (i: number) => ({ top: xy(i)[1], bottom: -xy(i)[1], left: xy(i)[0], right: -xy(i)[0] } as Record<string, number>)[fromEnd]!;
      const path = walk(score(ends[0]!) <= score(ends[1]!) ? ends[0]! : ends[1]!);
      expect(runLens(path).join(), `seed ${s}`).toBe(runs.join());
      // Keep the runs before the odd one, then continue with the stated rhythm using the line's own two step directions.
      const keep = runs.slice(0, odd).reduce((a, b) => a + b, 0);
      // The straight step comes from inside a run of 2 or more, the diagonal step from a run boundary.
      const starts = runs.map((_, k) => runs.slice(0, k).reduce((a, b) => a + b, 0));
      const long = runs.findIndex((n) => n >= 2);
      const [x0, y0] = xy(path[starts[long]!]!), [x1, y1] = xy(path[starts[long]! + 1]!);
      const major = [x1 - x0, y1 - y0] as const;
      const [bx0, by0] = xy(path[starts[1]! - 1]!), [bx1, by1] = xy(path[starts[1]!]!);
      const diag = [bx1 - bx0, by1 - by0] as const;
      const cells = new Array<number>(p.cells.length).fill(0);
      path.slice(0, keep).forEach((i) => { cells[i] = 1; });
      let [cx, cy] = xy(path[keep - 1]!);
      const lo = Math.floor(prov.ratio), hi = Math.ceil(prov.ratio);
      let next = lo === hi ? lo : runs[odd - 1] === lo ? hi : lo;
      let placed = keep;
      while (placed < path.length) {
        for (let k = 0; k < next && placed < path.length; k++) {
          [cx, cy] = k === 0 ? [cx + diag[0], cy + diag[1]] : [cx + major[0], cy + major[1]];
          if (cx < 0 || cy < 0 || cx >= p.w || cy >= p.h) { placed = path.length; break; }
          cells[cy * p.w + cx] = 1; placed++;
        }
        if (lo !== hi) next = next === lo ? hi : lo;
      }
      const r = gradeEdit(q, cells);
      expect(r.pass, `seed ${s}: ${r.messages.join(' ')}`).toBe(true);
      tried++;
    }
    expect(tried).toBeGreaterThan(50);
  });
});
