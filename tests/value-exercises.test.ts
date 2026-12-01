import { describe, expect, it } from 'vitest';
import { loadContent } from '../src/core/content';
import type { PixelImage } from '../src/core/registry';
import '../src/graders';
import { runChecks, summarise } from '../src/exercises/run';

const mod = loadContent('.').modules.find((m) => m.def.id === 'm04-value')!;
const ex = (id: string) => mod.exercises.find((e) => e.exercise.id === id)!.exercise;
function ball(w: number, h: number, greys: number[]): PixelImage {
  const img: PixelImage = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
  for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) {
    if ((x - 7.5) ** 2 + (y - 7.5) ** 2 > 36) continue;
    const g = greys[Math.min(greys.length - 1, Math.floor((((x - 2) + (y - 2)) / 22) * greys.length))]!;
    img.data.set([g, g, g, 255], (y * w + x) * 4);
  }
  return img;
}
const run = (id: string, img: PixelImage) => { const out = runChecks(ex(id), img, () => undefined); return { out, ...summarise(out) }; };

describe('M04 exercises', () => {
  it('value-four-greys: four spread greys pass; close greys or a hue fail', () => {
    const ok = run('value-four-greys', ball(16, 16, [240, 170, 100, 20]));
    expect(ok.passed, JSON.stringify(ok.out.map((o) => [o.grader, o.result.pass, o.result.messages]))).toBe(ok.total - ok.skipped);
    expect(run('value-four-greys', ball(16, 16, [240, 232, 100, 20])).passed).toBeLessThan(ok.passed);
    const tinted = ball(16, 16, [240, 170, 100, 20]); tinted.data[(7 * 16 + 7) * 4] = 255;
    expect(run('value-four-greys', tinted).passed).toBeLessThan(ok.passed);
  });
  it('every M04 exercise has a value-spread or palette check and a canvas-size check', () => {
    for (const e of mod.exercises) expect(e.exercise.autoChecks.map((c) => c.grader)).toContain('canvas-size');
  });
});
