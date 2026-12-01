import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import { renderImage, type ImageRef } from '../src/render/image-ref';
import type { LightDirectionPayload } from '../src/generators/light-direction';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const diffs = [1, 2, 3, 4, 5];
const objs = (r: ImageRef) => (r.params as { objects: LightDirectionPayload[] }).objects;
const gap = (a: number, b: number) => Math.min((a - b + 8) % 8, (b - a + 8) % 8);

describe('item-set-inconsistent', () => {
  it('the answer covers exactly the odd icon, which differs by light or by hue', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('item-set-inconsistent', s, diffs[s % 5]);
      const p = q.payload as ClickPixelPayload, list = objs(p.image);
      const region = (q.answer as ClickPixelAnswer).regions[0]!;
      const odd = Math.floor(region[0]!.x / 32);
      expect(region.every((px) => Math.floor(px.x / 32) === odd)).toBe(true);
      const others = list.filter((_, i) => i !== odd);
      const kind = (q.provenance.params as { kind: string }).kind;
      if (kind === 'light') { expect(new Set(others.map((o) => o.dir)).size).toBe(1); expect(gap(list[odd]!.dir, others[0]!.dir), `seed ${s}`).toBeGreaterThanOrEqual(2); }
      else { expect(new Set(list.map((o) => o.dir)).size).toBe(1); expect(list[odd]!.ramp[3]).not.toBe(others[0]!.ramp[3]); }
      expect(q.explain.perOption!.floor).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('item-set-inconsistent', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('item-set-pick-fit', () => {
  it('the right option shares the set lamp and colour family, the others break one or both', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('item-set-pick-fit', s, diffs[s % 5]);
      const p = q.payload as { reference: ImageRef; options: { id: string; image: ImageRef }[] };
      const lamp = objs(p.reference)[0]!.dir;
      for (const o of p.options) {
        const pl = o.image.params as LightDirectionPayload;
        expect(pl.dir === lamp, `seed ${s} ${o.id}`).toBe(o.id === 'fits' || o.id === 'colour');
        if (o.id !== 'fits') expect(q.explain.perOption![o.id]).toBeTruthy();
      }
      expect(q.answer).toBe('fits');
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('item-set-pick-fit', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('icon-readability-ab', () => {
  it('the right pick has the wider value range', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('icon-readability-ab', s, diffs[s % 5]);
      const p = q.payload as { options: { id: string; image: ImageRef }[] };
      const spread = (o: { image: ImageRef }) => { const im = renderImage(o.image); let lo = 255, hi = 0; for (let i = 0; i < im.data.length; i += 4) { const v = im.data[i]! + im.data[i + 1]! + im.data[i + 2]!; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; };
      const pick = (q.answer as { pick: string }).pick;
      const [a, b] = [spread(p.options[0]!), spread(p.options[1]!)];
      expect(pick === '0' ? a > b : b > a, `seed ${s}`).toBe(true);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('icon-readability-ab', s, diffs[s % 5]).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});
