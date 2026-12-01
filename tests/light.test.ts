import { describe, expect, it } from 'vitest';
import { graders } from '../src/core/registry';
import '../src/graders';
import { angleDiff, estimateLight, parseAngle } from '../src/graders/analysis/light';
import { paletteValues, valueRange } from '../src/graders/analysis/value';
import { rampFromHex } from '../src/render/ramp';
import { LIGHT_NAMES, shade, sphereForm, type ShadingError } from '../src/render/shading';

const ramp = rampFromHex(['#2b0f1e', '#5a1a2e', '#8a2b3a', '#c9473f', '#f0874a', '#ffd98a']);
/** A sphere on a transparent background (stage and cast shadow removed, as a learner's export would be). */
function sphere(dir: number, error?: ShadingError) {
  const { image, tones } = shade({ form: sphereForm(), ramp, dir, error });
  tones.forEach((t, i) => { if (t === 'stage' || t === 'cast') image.data[i * 4 + 3] = 0; });
  return image;
}

describe('estimateLight', () => {
  it('finds each of the 8 lamp directions within 30°', () => {
    for (let d = 0; d < 8; d++) {
      const est = estimateLight(sphere(d));
      expect(angleDiff(est.angle!, parseAngle(LIGHT_NAMES[d]))).toBeLessThan(30);
    }
  });
  it('rates a pillow-shaded sphere much higher than a lit one', () => {
    const lit = estimateLight(sphere(7)).pillow, pil = estimateLight(sphere(7, 'pillow')).pillow;
    expect(pil).toBeGreaterThan(0.6);
    expect(lit).toBeLessThan(0.4);
  });
  it('flat images have no light', () => {
    const flat = { width: 3, height: 3, data: new Uint8ClampedArray(36).fill(200) };
    expect(estimateLight(flat).angle).toBeUndefined();
  });
});

describe('graders light-direction and pillow', () => {
  it('light-direction passes the right side and fails the opposite', () => {
    const g = graders.get('light-direction');
    expect(g(sphere(7), { expected: 'top-left', tolerance: 45 }).pass).toBe(true);
    expect(g(sphere(3), { expected: 'top-left', tolerance: 45 }).pass).toBe(false);
  });
  it('pillow grader', () => {
    const g = graders.get('pillow');
    expect(g(sphere(7), { maxScore: 0.4 }).pass).toBe(true);
    expect(g(sphere(7, 'pillow'), { maxScore: 0.4 }).pass).toBe(false);
  });
});

describe('value helpers', () => {
  it('sorts palette by value and measures range', () => {
    const img = { width: 2, height: 1, data: new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]) };
    expect(paletteValues(img).map((c) => c.hex)).toEqual(['#000000', '#ffffff']);
    expect(valueRange(img)).toBeCloseTo(1, 2);
  });
  it('parseAngle', () => {
    expect(parseAngle('top-left')).toBe(315);
    expect(parseAngle(-90)).toBe(270);
    expect(() => parseAngle('sideways')).toThrow();
  });
});
