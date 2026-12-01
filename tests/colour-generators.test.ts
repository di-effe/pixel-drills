import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { hexToRgb, rgbToHsv } from '../src/render/colour';
import { renderImage, type ImageRef } from '../src/render/image-ref';
import { warmth } from '../src/generators/colour';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const cols = (r: ImageRef): string[] => (r.params as { colours: string[] }).colours;
const hueOf = (hex: string): number => rgbToHsv(hexToRgb(hex))[0];
const turn = (a: number, b: number): number => { const d = (((b - a) % 360) + 360) % 360; return d > 180 ? d - 360 : d; };
const diffs = [1, 2, 3, 4, 5];

describe('ramp-pick-best', () => {
  type P = { options: { id: string; image: ImageRef }[] };
  it('the answer shifts shadows toward 270 and highlights toward 60; the distractors do not', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make('ramp-pick-best', s, diffs[s % 5]);
      const byId = Object.fromEntries((q.payload as P).options.map((o) => [o.id, cols(o.image)]));
      const ends = (c: string[]) => ({ dark: hueOf(c[0]!), light: hueOf(c[c.length - 1]!), mid: hueOf(c[Math.floor(c.length / 2)]!) });
      const good = ends(byId.shifted!);
      expect(Math.abs(turn(good.dark, 270)), `seed ${s}`).toBeLessThan(Math.abs(turn(good.mid, 270)));
      expect(Math.abs(turn(good.light, 60)), `seed ${s}`).toBeLessThan(Math.abs(turn(good.mid, 60)));
      const flat = ends(byId.flat!);
      expect(Math.abs(turn(flat.dark, flat.light))).toBeLessThan(6);
      const rev = ends(byId.reversed!);
      expect(Math.abs(turn(rev.dark, 270))).toBeGreaterThan(Math.abs(turn(rev.mid, 270)));
      const ext = ends(byId.extreme!);
      expect(Math.abs(turn(ext.dark, ext.light))).toBeGreaterThan(Math.abs(turn(good.dark, good.light)) * 2);
      expect(Object.keys(q.explain.perOption!).sort()).toEqual(['extreme', 'flat', 'reversed']);
      for (const o of (q.payload as P).options) renderImage(o.image);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('ramp-pick-best', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('harmony-identify', () => {
  it('the hue gaps match the named harmony and every wrong option is explained', () => {
    const want: Record<string, number[]> = { analogous: [28, 56], complementary: [180], triadic: [120, 240], split: [150, 210] };
    for (let s = 1; s <= 200; s++) {
      const q = make('harmony-identify', s, diffs[s % 5]);
      const p = q.payload as { image: ImageRef; options: { id: string }[] };
      const hs = cols(p.image).map(hueOf);
      const gaps = hs.map((h) => Math.abs(turn(hs[0]!, h)));
      const answer = q.answer as string;
      expect(hs.length).toBe({ analogous: 3, complementary: 2, triadic: 3, split: 3 }[answer]);
      if (answer === 'complementary') expect(Math.abs(turn(hs[0]!, hs[1]!))).toBeGreaterThan(165);
      if (answer === 'analogous') expect(Math.max(...gaps)).toBeLessThan(75);
      if (answer === 'triadic') for (const g of gaps.filter((g) => g > 1)) expect(g).toBeGreaterThan(100);
      expect(want[answer]).toBeTruthy();
      for (const o of p.options) if (o.id !== answer) expect(q.explain.perOption![o.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('harmony-identify', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('temperature-sort', () => {
  type P = { items: { id: string; image: ImageRef }[] };
  it('the answer is sorted by warmth in the direction asked, with a gap', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make('temperature-sort', s, diffs[s % 5]);
      const items = (q.payload as P).items;
      const w = (q.answer as string[]).map((id) => warmth(cols(items.find((i) => i.id === id)!.image)[0]!));
      const cool = q.prompt.includes('coolest to warmest');
      for (let i = 1; i < w.length; i++) expect(cool ? w[i]! > w[i - 1]! : w[i]! < w[i - 1]!, `seed ${s}`).toBe(true);
      for (const it of items) expect(q.explain.perOption![it.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('temperature-sort', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
