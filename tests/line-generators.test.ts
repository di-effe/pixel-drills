import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { findDoubles, findJaggies, traceLine } from '../src/graders/analysis/lines';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import { PixelBuffer } from '../src/render/buffer';
import type { ImageRef } from '../src/render/image-ref';
import { renderImage } from '../src/render/image-ref';
import { LINE_PIXELS } from '../src/render/lines';

const make = (id: string, seed: number, difficulty = 3) =>
  generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });

/** The line pixels alone on a transparent canvas, so the grader analysis can run on them. */
function lineOnly(ref: ImageRef): PixelBuffer {
  const p = ref.params as { pixels: [number, number][] };
  expect(ref.renderer).toBe(LINE_PIXELS);
  const b = new PixelBuffer(32, 32);
  for (const [x, y] of p.pixels) b.set(x, y, [255, 255, 255]);
  return b;
}
const diffs = [1, 2, 3, 4, 5];

describe('line-ratio-jaggies', () => {
  it('is deterministic for a fixed seed', () => expect(make('line-ratio-jaggies', 5)).toEqual(make('line-ratio-jaggies', 5)));
  it('the answer is exactly the run that findJaggies flags, and nothing else is a jaggy', () => {
    for (let s = 1; s <= 300; s++) {
      const q = make('line-ratio-jaggies', s, diffs[s % 5]);
      const img = lineOnly((q.payload as ClickPixelPayload).image);
      const found = findJaggies(traceLine(img));
      expect(found, `seed ${s}`).toHaveLength(1);
      const answer = (q.answer as ClickPixelAnswer).regions[0]!;
      const key = (p: { x: number; y: number }) => `${p.x},${p.y}`;
      expect(new Set(found[0]!.pixels.map(key))).toEqual(new Set(answer.map(key)));
      expect(Object.keys(q.explain.perOption!).sort()).toEqual(['background', 'line']);
      expect(q.hint).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct images over 1,000 seeds, at several difficulties', () => {
    for (const d of [1, 3, 5]) {
      const seen = new Set<string>();
      for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify((make('line-ratio-jaggies', s, d).payload as ClickPixelPayload).image));
      expect(seen.size, `difficulty ${d}`).toBeGreaterThanOrEqual(1000);
    }
  });
});

describe('doubles-click', () => {
  it('the answer pixel is a double and the line is otherwise clean', () => {
    for (let s = 1; s <= 300; s++) {
      const q = make('doubles-click', s, diffs[s % 5]);
      const img = lineOnly((q.payload as ClickPixelPayload).image);
      const [extra] = (q.answer as ClickPixelAnswer).regions[0]!;
      expect(findDoubles(img).some((p) => p.x === extra!.x && p.y === extra!.y), `seed ${s}`).toBe(true);
      img.set(extra!.x, extra!.y, [0, 0, 0], 0); // remove it: a clean, doubles-free line must remain
      expect(findDoubles(img), `seed ${s}`).toHaveLength(0);
      expect(findJaggies(traceLine(img)), `seed ${s}`).toHaveLength(0);
    }
  });
  it('produces >= 1,000 distinct images over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify((make('doubles-click', s).payload as ClickPixelPayload).image));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('line-pick-clean', () => {
  it('exactly one option is clean; the others have a jaggy or a double, each explained', () => {
    for (let s = 1; s <= 300; s++) {
      const q = make('line-pick-clean', s, diffs[s % 5]);
      const opts = (q.payload as { options: { id: string; image: ImageRef }[] }).options;
      expect(opts).toHaveLength(4);
      const clean = opts.filter((o) => {
        const img = lineOnly(o.image);
        return findDoubles(img).length === 0 && findJaggies(traceLine(img)).length === 0;
      });
      expect(clean.map((o) => o.id), `seed ${s}`).toEqual([q.answer]);
      for (const o of opts) if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('options share one size so the length does not give the answer away', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make('line-pick-clean', s);
      const counts = (q.payload as { options: { image: ImageRef }[] }).options.map((o) => lineOnly(o.image))
        .map((img) => { const xs: number[] = [], ys: number[] = []; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (img.get(x, y).a) { xs.push(x); ys.push(y); } return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); });
      // the longer side of each line (its major axis) is the same for every option
      expect(Math.max(...counts) - Math.min(...counts), `seed ${s}`).toBeLessThanOrEqual(1);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('line-pick-clean', s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
