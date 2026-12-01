import { describe, expect, it } from 'vitest';
import { loadContent } from '../src/core/content';
import type { PixelImage } from '../src/core/registry';
import '../src/graders';
import { quarterArcPath } from '../src/render/curves';
import { runChecks, summarise } from '../src/exercises/run';
import { pixelsFromRuns } from '../src/render/lines';

/** Every M01 exercise can be passed by a correct drawing, and fails on a flawed one (so the checks are neither too loose nor too strict). */
const content = loadContent('.');
const mod = content.modules.find((m) => m.def.id === 'm01-lines')!;
const ex = (id: string) => mod.exercises.find((e) => e.exercise.id === id)!.exercise;
const none = () => undefined;

function draw(w: number, h: number, pixels: { x: number; y: number }[], extraColour = false): PixelImage {
  const img = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
  pixels.forEach((p, i) => img.data.set(extraColour && i === 0 ? [200, 50, 50, 255] : [30, 30, 30, 255], (p.y * w + p.x) * 4));
  return img;
}
const at = (pixels: { x: number; y: number }[], ox: number, oy: number) => pixels.map((p) => ({ x: p.x + ox, y: p.y + oy }));
const repeat = (pattern: number[], times: number) => Array.from({ length: times }, () => pattern).flat();
const verdict = (id: string, img: PixelImage) => { const out = runChecks(ex(id), img, none); return { out, ...summarise(out) }; };

describe('M01 exercises', () => {
  it('line-two-to-one: runs of 2 pass; a jaggy, a double or a second colour fail', () => {
    const good = at(pixelsFromRuns(repeat([2], 15)), 1, 0);
    const r = verdict('line-two-to-one', draw(32, 16, good));
    expect(r.passed, JSON.stringify(r.out.map((o) => [o.grader, o.result.pass]))).toBe(r.total - r.skipped);
    expect(verdict('line-two-to-one', draw(32, 16, at(pixelsFromRuns([...repeat([2], 6), 4, ...repeat([2], 6)]), 1, 0))).passed).toBeLessThan(r.passed);
    expect(verdict('line-two-to-one', draw(32, 16, good, true)).passed).toBeLessThan(r.passed);
    expect(verdict('line-two-to-one', draw(32, 16, at(pixelsFromRuns(repeat([3], 10)), 1, 0))).passed).toBeLessThan(r.passed);
  });
  it('line-three-to-one: runs of 3 pass, runs of 2 fail', () => {
    const r = verdict('line-three-to-one', draw(32, 16, at(pixelsFromRuns(repeat([3], 10)), 1, 2)));
    expect(r.passed).toBe(r.total - r.skipped);
    expect(verdict('line-three-to-one', draw(32, 16, at(pixelsFromRuns(repeat([2], 15)), 1, 0))).passed).toBeLessThan(r.passed);
  });
  it('quarter-arc: a smooth arc passes, the bumpy arc from the curve-bump item fails', () => {
    const r = verdict('quarter-arc', draw(24, 24, at(quarterArcPath(18, 18), 1, 1)));
    expect(r.passed, JSON.stringify(r.out.map((o) => [o.grader, o.result.pass]))).toBe(r.total - r.skipped);
    const bumpy = ['xxxx...........', '....xx.........', '......xxx......', '.........x.....', '..........x....', '...........x...', '............x..', '.............x.', '.............x.', '..............x', '..............x', '..............x', '..............x'];
    const pixels = bumpy.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === 'x' ? [{ x, y }] : [])));
    const bad = verdict('quarter-arc', draw(24, 24, at(pixels, 1, 1)));
    expect(bad.out.find((o) => o.grader === 'curve-monotonic')!.result.pass).toBe(false);
  });
  it('clean-long-line: an alternating 2,3 line passes; a bulging run fails', () => {
    const good = at(pixelsFromRuns(repeat([2, 3], 7)), 1, 2);
    const r = verdict('clean-long-line', draw(40, 24, good));
    expect(r.passed).toBe(r.total - r.skipped);
    expect(verdict('clean-long-line', draw(40, 24, at(pixelsFromRuns([2, 3, 2, 3, 2, 3, 7, 2, 3, 2, 3]), 1, 2))).passed).toBeLessThan(r.passed);
  });
  it('boss-clean-long-line: a long clean line passes; an orphan pixel fails', () => {
    const good = at(pixelsFromRuns(repeat([3, 4], 6)), 2, 3);
    const r = verdict('boss-clean-long-line', draw(48, 24, good));
    expect(r.passed).toBe(r.total - r.skipped);
    expect(verdict('boss-clean-long-line', draw(48, 24, [...good, { x: 40, y: 20 }])).passed).toBeLessThan(r.passed);
  });
});
