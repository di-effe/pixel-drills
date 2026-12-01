import { describe, expect, it } from 'vitest';
import { loadContent } from '../src/core/content';
import type { PixelImage } from '../src/core/registry';
import '../src/graders';
import { runChecks, summarise } from '../src/exercises/run';
import { discMask, maskPixels } from '../src/graders/analysis/circles';

/** The M03 exercises accept a clean outlined shape and reject one with a double. */
const mod = loadContent('.').modules.find((m) => m.def.id === 'm03-outlines')!;
const ex = (id: string) => mod.exercises.find((e) => e.exercise.id === id)!.exercise;

// A diamond: fill and a pixel-perfect diagonal outline (no doubles).
const DIAMOND = ['...aa...', '..abba..', '.abbbba.', 'abbbbbba', '.abbbba.', '..abba..', '...aa...'];
const BAD = ['...aa...', '..aabba.', '.abbbba.', 'abbbbbba', '.abbbba.', '..abba..', '...aa...'];
const COL: Record<string, number[]> = { a: [20, 20, 30, 255], b: [200, 90, 60, 255] };
function draw(rows: string[], w: number, h: number): PixelImage {
  const img: PixelImage = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') img.data.set(COL[ch]!, ((y + 2) * w + x + 2) * 4); }));
  return img;
}
const ids = ['outline-black-circle', 'inner-lines', 'boss-outline-set'];
const sizes: Record<string, [number, number]> = { 'outline-black-circle': [16, 16], 'inner-lines': [24, 20], 'boss-outline-set': [32, 32] };
describe('M03 exercises', () => {
  it.each(ids)('%s: clean outline passes, a double fails', (id) => {
    const [w, h] = sizes[id]!;
    const ok = runChecks(ex(id), draw(DIAMOND, w, h), () => undefined), bad = runChecks(ex(id), draw(BAD, w, h), () => undefined);
    expect(summarise(ok).passed, JSON.stringify(ok.map((o) => [o.grader, o.result.pass, o.result.messages]))).toBe(summarise(ok).total - summarise(ok).skipped);
    expect(summarise(bad).passed).toBeLessThan(summarise(ok).passed);
  });
  it('a clean filled disc has a pixel-perfect outer edge, so outline-clean accepts it', () => {
    const img: PixelImage = { width: 16, height: 16, data: new Uint8ClampedArray(16 * 16 * 4) };
    for (const p of maskPixels(discMask(12))) img.data.set([0, 0, 0, 255], ((p.y + 2) * 16 + p.x + 2) * 4);
    const r = runChecks(ex('outline-black-circle'), img, () => undefined);
    expect(r.find((o) => o.grader === 'outline-clean')!.result.pass).toBe(true);
  });
});
