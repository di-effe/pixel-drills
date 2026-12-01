import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { lightImage, type LightDirectionPayload } from '../src/generators/light-direction';
import { renderImage } from '../src/render/image-ref';
import type { SpotErrorPayload } from '../src/generators/shading-spot-error';

const make = (seed: number, difficulty = 5) =>
  generators.get('shading-spot-error')(createRng(seed), { seed, difficulty }, { source: 'test' });
const look = (q: ReturnType<typeof make>) => (q.payload as SpotErrorPayload).image.params as LightDirectionPayload;
const px = (q: ReturnType<typeof make>) => Array.from(renderImage((q.payload as SpotErrorPayload).image).data).join(',');

describe('shading-spot-error generator', () => {
  it('is deterministic for a fixed seed', () => {
    expect(make(42)).toEqual(make(42));
  });
  it('answer is among the options; every distractor is explained', () => {
    for (let s = 1; s <= 300; s++) {
      const d = 1 + (s % 5);
      const q = make(s, d);
      const p = q.payload as SpotErrorPayload;
      expect(p.options.map((o) => o.id)).toContain(q.answer);
      expect(Object.keys(q.explain.perOption!)).toHaveLength(p.options.length - 1);
      expect(q.explain.perOption![q.answer as string]).toBeUndefined();
    }
  });
  it('every error actually changes the picture compared with the clean render', () => {
    for (let s = 1; s <= 300; s++) {
      const q = make(s);
      const img = look(q);
      if (img.error === undefined) continue;
      const clean = Array.from(renderImage(lightImage({ ...img, error: undefined })).data).join(',');
      expect(px(q), `seed ${s} error ${img.error}`).not.toBe(clean);
    }
  });
  it('covers every error id at difficulty 5', () => {
    const seen = new Set<unknown>();
    for (let s = 1; s <= 300; s++) seen.add(make(s).answer);
    expect(seen.size).toBe(7);
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(look(make(s))));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
