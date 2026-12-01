import { describe, expect, it } from 'vitest';
import { findDoubles, findJaggies, traceLine } from '../src/graders/analysis/lines';
import { bundledModules } from '../src/core/content-bundle';
import '../src/generators';
import { renderImage } from '../src/render/image-ref';
import { createRng } from '../src/core/rng';
import { buildLine, ratioRuns } from '../src/render/lines';

const runsOf = (params: Record<string, unknown>): number[] => {
  const img = renderImage({ renderer: 'lines-figure', params });
  // the figure is yellow line pixels on a dark stage: take the line colour as "opaque"
  const out = { width: img.width, height: img.height, data: new Uint8ClampedArray(img.width * img.height * 4) };
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const px = img.get(x, y), line = px.rgb[0] > 200 && px.rgb[1] > 180;   // '#f2d16b'
    if (line) { const i = (y * img.width + x) * 4; out.data.set([255, 255, 255, 255], i); }
  }
  const t = traceLine(out);
  expect(t.ok, JSON.stringify(params)).toBe(true);
  return t.ok ? t.runs.map((r) => r.length) : [];
};

describe('lines-figure { ratio, length }', () => {
  it('a whole-number ratio draws EQUAL runs, at every length (the "3:1 picture has a 2 in it" bug)', () => {
    for (const ratio of [1, 2, 3, 4, 5]) for (const length of [8, 10, 12, 16, 18, 20, 24]) {
      if (ratio === 1) continue;                      // 1:1 is a diagonal of single pixels: traceLine needs runs along one axis
      const runs = runsOf({ ratio, length });
      expect(new Set(runs).size, `ratio ${ratio} length ${length}: ${runs.join(',')}`).toBe(1);
      expect(runs[0]).toBe(ratio);
    }
  });
  it('accepts the ratio as a string, as the quiz slots pass it', () => {
    expect(new Set(runsOf({ ratio: '3', length: 18 })).size).toBe(1);
  });
  it('a ratio between whole numbers mixes the two nearest run lengths and is still clean', () => {
    const runs = runsOf({ ratio: 2.5, length: 20 });
    expect(new Set(runs.slice(1, -1)).size).toBeLessThanOrEqual(2);
    expect(Math.max(...runs)).toBeLessThanOrEqual(3);
  });
  it('every authored quiz figure that uses a whole-number ratio draws equal runs', () => {
    for (const m of bundledModules()) for (const { item } of m.items) {
      const fig = (item as { figure?: { renderer: string; params: Record<string, unknown> } }).figure;
      const slots = (item as { slots?: Record<string, string[]> }).slots;
      if (fig?.renderer !== 'lines-figure' || fig.params.ratio === undefined) continue;
      const values = typeof fig.params.ratio === 'string' && fig.params.ratio.startsWith('{') ? (slots?.[fig.params.ratio.slice(1, -1)] ?? []) : [fig.params.ratio];
      for (const v of values) {
        const runs = runsOf({ ...fig.params, ratio: v });
        expect(new Set(runs).size, `${item.id} ratio ${v}: ${runs.join(',')}`).toBe(1);
      }
    }
  });
});
describe('ratioRuns and buildLine (the line playground and the line drills)', () => {
  it('a whole-number ratio has equal interior runs, partial ends, and the asked length', () => {
    for (const ratio of [1, 2, 3, 4, 5]) for (let length = 10; length <= 30; length++) {
      const runs = ratioRuns(length, ratio);
      expect(runs.reduce((a, b) => a + b, 0), `ratio ${ratio} length ${length}`).toBe(length);
      const interior = runs.slice(1, -1);
      expect(new Set(interior).size, `ratio ${ratio} length ${length}: ${runs.join(',')}`).toBeLessThanOrEqual(1);
      if (interior.length) expect(interior[0]).toBe(ratio);
      expect(Math.max(runs[0]!, runs[runs.length - 1]!)).toBeLessThanOrEqual(ratio);   // the ends are never longer than a full run
    }
  });
  it('a ratio between whole numbers mixes only its two nearest lengths', () => {
    for (const ratio of [1.5, 2.5, 3.5]) for (let length = 12; length <= 30; length++) {
      const interior = ratioRuns(length, ratio).slice(1, -1);
      for (const r of interior) expect([Math.floor(ratio), Math.ceil(ratio)], `ratio ${ratio} length ${length}`).toContain(r);
      interior.forEach((r, i) => { if (i) expect(r, `ratio ${ratio} length ${length}: ${ratioRuns(length, ratio).join(',')}`).not.toBe(interior[i - 1]); }); // strictly alternating, no stray 1,1
    }
  });
  it('buildLine draws a clean whole-number line with no stray run (the playground bug: 3:1 had a 4 in the middle)', () => {
    for (const ratio of [2, 3, 4]) for (let s = 1; s <= 60; s++) {
      const line = buildLine(createRng(s), { length: 26, ratio, flaw: 'none', layout: { steep: false, flipX: false, flipY: false } });
      if (!line) continue;
      expect(new Set(line.runs.slice(1, -1)).size, `ratio ${ratio} seed ${s}: ${line.runs.join(',')}`).toBe(1);
    }
  });
});
void findDoubles; void findJaggies;
