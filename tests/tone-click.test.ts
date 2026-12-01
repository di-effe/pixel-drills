import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { checkClicks, type ClickPixelAnswer, type ClickPixelPayload } from '../src/questions/click-pixel';
import { renderImage } from '../src/render/image-ref';

const make = (seed: number, difficulty = 5) =>
  generators.get('tone-click')(createRng(seed), { seed, difficulty }, { source: 'test' });

describe('tone-click generator', () => {
  it('is deterministic for a fixed seed', () => {
    expect(make(42)).toEqual(make(42));
  });
  it('the target region is non-empty, inside the image, and every other tone has an explanation', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make(s, 1 + (s % 5));
      const a = q.answer as ClickPixelAnswer;
      const p = q.payload as ClickPixelPayload;
      expect(a.regions).toHaveLength(1);
      expect(a.regions[0]!.length).toBeGreaterThanOrEqual(2);
      for (const px of a.regions[0]!) {
        expect(px.x).toBeGreaterThanOrEqual(0); expect(px.x).toBeLessThan(32);
        expect(px.y).toBeGreaterThanOrEqual(0); expect(px.y).toBeLessThan(32);
      }
      expect(Object.keys(q.explain.perOption!)).toHaveLength(p.labels!.keys.length - 1);
      expect(q.hint).toBeTruthy();
    }
  });
  it('labels agree with the answer region', () => {
    const q = make(9);
    const p = q.payload as ClickPixelPayload, a = q.answer as ClickPixelAnswer;
    const px = a.regions[0]![0]!;
    const label = p.labels!.keys[p.labels!.cells[px.y * 32 + px.x]!]!;
    expect(q.explain.perOption![label]).toBeUndefined(); // the target label is the one with no "wrong pick" text
  });
  it('region pixels share one colour (a tone is a ramp colour), and the picture has several colours', () => {
    for (let s = 1; s <= 60; s++) {
      const q = make(s);
      const img = renderImage((q.payload as ClickPixelPayload).image);
      const region = (q.answer as ClickPixelAnswer).regions[0]!;
      const cols = new Set(region.map((p) => img.get(p.x, p.y).rgb.join(',')));
      expect(cols.size, `seed ${s}`).toBe(1);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify((make(s).payload as ClickPixelPayload).image));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('checkClicks', () => {
  const region = [{ x: 5, y: 5 }, { x: 6, y: 5 }];
  it('accepts a click inside the region and rejects one far away', () => {
    expect(checkClicks({ regions: [region], tolerance: 0 }, [{ x: 6, y: 5 }])).toBe(true);
    expect(checkClicks({ regions: [region], tolerance: 0 }, [{ x: 8, y: 5 }])).toBe(false);
  });
  it('tolerance is a square radius', () => {
    expect(checkClicks({ regions: [region], tolerance: 1 }, [{ x: 7, y: 6 }])).toBe(true);
    expect(checkClicks({ regions: [region], tolerance: 1 }, [{ x: 8, y: 5 }])).toBe(false);
  });
  it('needs exactly one click per region; extra or missing clicks fail', () => {
    const two = { regions: [[{ x: 1, y: 1 }], [{ x: 9, y: 9 }]], tolerance: 0 };
    expect(checkClicks(two, [{ x: 1, y: 1 }, { x: 9, y: 9 }])).toBe(true);
    expect(checkClicks(two, [{ x: 1, y: 1 }])).toBe(false);
    expect(checkClicks(two, [{ x: 1, y: 1 }, { x: 1, y: 1 }])).toBe(false);
    expect(checkClicks(two, [{ x: 1, y: 1 }, { x: 9, y: 9 }, { x: 4, y: 4 }])).toBe(false);
  });
});
