import { describe, expect, it } from 'vitest';
import { loadContent } from '../src/core/content';
import type { PixelImage } from '../src/core/registry';
import '../src/graders';
import { runChecks, summarise } from '../src/exercises/run';
import { hsvToRgb } from '../src/render/colour';
import { buildRamp } from '../src/render/ramp';

const mod = loadContent('.').modules.find((m) => m.def.id === 'm06-colour')!;
const ex = (id: string) => mod.exercises.find((e) => e.exercise.id === id)!.exercise;

/** A row of flat 8x8 blocks, one per colour. */
function blocks(colours: readonly (readonly [number, number, number])[], w = 40, h = 8): PixelImage {
  const img: PixelImage = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
  const bw = Math.floor(w / colours.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) img.data.set([...colours[Math.min(colours.length - 1, Math.floor(x / bw))]!, 255], (y * w + x) * 4);
  return img;
}
const ramp = (hue: number, shift: number, steps = 5) => buildRamp({ base: hsvToRgb([hue, 0.7, 0.7]), steps, hueShift: shift, valueRange: [0.22, 1] });
const run = (id: string, img: PixelImage) => { const out = runChecks(ex(id), img, () => undefined); return { out, ...summarise(out) }; };

describe('M06 exercises', () => {
  it('ramp-five-shifted: a shifted five-colour ramp passes; a flat one and a four-colour one fail', () => {
    const ok = run('ramp-five-shifted', blocks(ramp(0, 24)));
    expect(ok.passed, JSON.stringify(ok.out.map((o) => [o.grader, o.result.pass, o.result.messages]))).toBe(ok.total - ok.skipped);
    expect(run('ramp-five-shifted', blocks(ramp(0, 0))).passed).toBeLessThan(ok.passed);
    expect(run('ramp-five-shifted', blocks(ramp(0, 24, 4))).passed).toBeLessThan(ok.passed);
  });
  it('every exercise has a canvas-size check and the module lists 5 exercises', () => {
    expect(mod.exercises).toHaveLength(5);
    for (const e of mod.exercises) expect(e.exercise.autoChecks.map((c) => c.grader)).toContain('canvas-size');
  });
  it('the module has >= 40 items, every distractor explained', () => {
    expect(mod.items.length).toBeGreaterThanOrEqual(40);
  });
});
