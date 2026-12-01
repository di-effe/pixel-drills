import { describe, expect, it } from 'vitest';
import { loadContent } from '../src/core/content';
import type { PixelImage } from '../src/core/registry';
import '../src/graders';
import { rampFromHex } from '../src/render/ramp';
import { shade, sphereForm } from '../src/render/shading';
import { reviewPacket } from '../src/exercises/review-packet';
import { runChecks, summarise } from '../src/exercises/run';

const content = loadContent('.');
const mod = content.modules.find((m) => m.def.id === 'm05-shading')!;
const ex = (id: string) => mod.exercises.find((e) => e.exercise.id === id)!.exercise;
const palettes = (ref: string) => content.palettes.find((p) => p.file.endsWith(ref))?.palette;
const WARM = palettes('drills-ramp-warm.yaml')!.colours;

/** A sphere on a transparent 24×24 canvas, lit from lamp `dir` (0..7). Pass bad=true for pillow shading. */
function sphere(dir: number, pillow = false): PixelImage {
  const { image, tones } = shade({ form: sphereForm(), ramp: rampFromHex(WARM), dir, error: pillow ? 'pillow' : undefined });
  tones.forEach((t, i) => { if (t === 'stage' || t === 'cast') image.data[i * 4 + 3] = 0; });
  return { width: image.width, height: image.height, data: image.data };
}
function crop24(img: PixelImage): PixelImage {
  const out = { width: 24, height: 24, data: new Uint8ClampedArray(24 * 24 * 4) };
  const ox = Math.floor((img.width - 24) / 2), oy = Math.floor((img.height - 24) / 2);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const sx = x + ox, sy = y + oy;
    if (sx >= 0 && sy >= 0 && sx < img.width && sy < img.height) out.data.set(img.data.subarray((sy * img.width + sx) * 4, (sy * img.width + sx) * 4 + 4), (y * 24 + x) * 4);
  }
  return out;
}

describe('runChecks', () => {
  it('resolves canvas, palette file and regions: auto for a good sphere', () => {
    const out = runChecks(ex('shade-one-sphere'), crop24(sphere(7)), palettes);
    const byGrader = Object.fromEntries(out.map((o) => [o.grader, o.result]));
    expect(byGrader['canvas-size']!.pass).toBe(true);
    expect(byGrader['palette-subset']!.pass).toBe(true);
    expect(byGrader['light-direction']!.pass).toBe(true);
    expect(byGrader['pillow']!.pass).toBe(true);
  });
  it('fails the light check when the lamp is on the wrong side', () => {
    const out = runChecks(ex('shade-one-sphere'), crop24(sphere(3)), palettes);
    expect(out.find((o) => o.grader === 'light-direction')!.result.pass).toBe(false);
  });
  it('catches pillow shading and reports the summary', () => {
    const out = runChecks(ex('shade-one-sphere'), crop24(sphere(7, true)), palettes);
    expect(out.find((o) => o.grader === 'pillow')!.result.pass).toBe(false);
    const s = summarise(out);
    expect(s.total).toBe(out.length);
    expect(s.passed).toBeLessThan(s.total);
  });
  it('reports a wrong canvas size and a missing palette without throwing', () => {
    const big = { width: 48, height: 48, data: new Uint8ClampedArray(48 * 48 * 4) };
    const out = runChecks(ex('shade-one-sphere'), big, () => undefined);
    expect(out[0]!.result.pass).toBe(false);
    expect(out.find((o) => o.grader === 'palette-subset')!.result.messages[0]).toMatch(/not found/);
  });
  it('treats an unknown grader as skipped', () => {
    const e = { ...ex('shade-one-sphere'), autoChecks: [{ grader: 'no-such-grader' }] };
    const out = runChecks(e, sphere(7), palettes);
    expect(summarise(out)).toEqual({ passed: 0, total: 0, skipped: 1 });
  });
});

describe('regions: auto', () => {
  const side = (a: PixelImage, b: PixelImage): PixelImage => {
    const data = new Uint8ClampedArray(48 * 24 * 4);
    for (let y = 0; y < 24; y++) { data.set(a.data.subarray(y * 96, y * 96 + 96), y * 192); data.set(b.data.subarray(y * 96, y * 96 + 96), y * 192 + 96); }
    return { width: 48, height: 24, data };
  };
  const check = (img: PixelImage) => runChecks(ex('shade-three-forms'), img, palettes).find((o) => o.grader === 'light-direction')!.result;
  it('passes when every form is lit from the top-left', () => {
    expect(check(side(crop24(sphere(7)), crop24(sphere(7)))).pass).toBe(true);
  });
  it('fails and names the form that is lit from the wrong side', () => {
    const r = check(side(crop24(sphere(7)), crop24(sphere(3))));
    expect(r.pass).toBe(false);
    expect(r.messages.join(' ')).toMatch(/Form 2/);
  });
});

describe('reviewPacket', () => {
  it('contains the brief, check results, rubric answers and the review prompt', () => {
    const e = ex('shade-one-sphere');
    const outcomes = runChecks(e, crop24(sphere(7)), palettes);
    const md = reviewPacket({ exercise: e, outcomes, rubric: [true, false], imageFile: 'shade-one-sphere.png', now: new Date('2026-12-01T10:00:00Z') });
    expect(md).toContain('# Pixel Drills review request: Shade one sphere');
    expect(md).toContain('2026-12-01');
    expect(md).toContain('shade-one-sphere.png');
    expect(md).toContain('Draw one sphere about 16 px');
    expect(md).toMatch(/- \[x\] `canvas-size`/);
    expect(md).toContain(`${e.rubric[0]}: **yes**`);
    expect(md).toContain(`${e.rubric[1]}: **no**`);
    if (e.rubric[2]) expect(md).toContain(`${e.rubric[2]}: **?**`);
  });
});
