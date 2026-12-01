import { describe, expect, it } from 'vitest';
import { loadContent } from '../src/core/content';
import type { PixelImage } from '../src/core/registry';
import '../src/graders';
import { discMask, maskPixels } from '../src/graders/analysis/circles';
import { runChecks, summarise } from '../src/exercises/run';

/** Every M02 circle exercise passes a correct drawing and fails a flawed one. */
const mod = loadContent('.').modules.find((m) => m.def.id === 'm02-shapes')!;
const ex = (id: string) => mod.exercises.find((e) => e.exercise.id === id)!.exercise;

function circles(w: number, h: number, sizes: number[], flaw?: (d: number, i: number) => { x: number; y: number }[]) {
  const img: PixelImage = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
  let x0 = 1;
  sizes.forEach((d, i) => {
    const px = flaw?.(d, i) ?? maskPixels(discMask(d));
    for (const p of px) img.data.set([30, 30, 30, 255], ((p.y + 1) * w + p.x + x0) * 4);
    x0 += d + 2;
  });
  return img;
}
const verdict = (id: string, img: PixelImage) => { const out = runChecks(ex(id), img, () => undefined); return { out, ...summarise(out) }; };
const CASES: [string, number, number, number[]][] = [
  ['circle-eight', 16, 16, [8]], ['circle-four-sizes', 48, 16, [4, 6, 8, 12]], ['circle-odd-even', 48, 16, [5, 6, 7, 9]],
  ['circle-big', 48, 28, [16, 24]], ['boss-circle-set', 72, 24, [5, 8, 11, 14, 18]],
];

describe('M02 exercises', () => {
  it.each(CASES)('%s: clean circles pass every check', (id, w, h, sizes) => {
    const r = verdict(id, circles(w, h, sizes));
    expect(r.passed, JSON.stringify(r.out.map((o) => [o.grader, o.result.pass, o.result.messages]))).toBe(r.total - r.skipped);
  });
  it.each(CASES)('%s: a bump or a wrong size fails', (id, w, h, sizes) => {
    const bump = circles(w, h, sizes, (d, i) => (i === 0 ? [...maskPixels(discMask(d)), { x: maskPixels(discMask(d)).find((p) => p.y === 0)!.x - 1, y: 0 }] : maskPixels(discMask(d))));
    expect(verdict(id, bump).passed).toBeLessThan(verdict(id, circles(w, h, sizes)).passed);
    const wrong = circles(w, h, sizes.map((d, i) => (i === 0 ? d + 1 : d)));
    expect(verdict(id, wrong).passed).toBeLessThan(verdict(id, circles(w, h, sizes)).passed);
  });
  it('three-primitive-items has a canvas, palette and orphan check', () => {
    expect(ex('three-primitive-items').autoChecks.map((c) => c.grader)).toEqual(['canvas-size', 'palette-count', 'orphans']);
  });
});
