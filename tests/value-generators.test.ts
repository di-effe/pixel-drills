import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators, questionTypes } from '../src/core/registry';
import '../src/questions';
import '../src/generators';
import { renderImage, type ImageRef } from '../src/render/image-ref';
import { greyBuffer, greyOfL, valueOf } from '../src/render/value';
import { PixelBuffer } from '../src/render/buffer';
import { oklabL } from '../src/render/colour';

const make = (id: string, seed: number, difficulty = 3) =>
  generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
type Opts = { options: { id: string; image: ImageRef }[] };
const swatch = (r: ImageRef) => (r.params as { colour: string }).colour;

describe('greyOfL', () => {
  it('round-trips OKLab lightness to within rounding', () => {
    for (const l of [0.1, 0.3, 0.5, 0.7, 0.9]) expect(Math.abs(oklabL(greyOfL(l)) - l)).toBeLessThan(0.01);
  });
});

describe('value-extreme', () => {
  it('the answer is the true extreme by OKLab value, and every other option is explained', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('value-extreme', s, 1 + (s % 5));
      const o = (q.payload as Opts).options;
      const vals = o.map((x) => valueOf(swatch(x.image)));
      const darkest = q.prompt.includes('lowest');
      const best = darkest ? Math.min(...vals) : Math.max(...vals);
      expect(vals[Number(q.answer)], `seed ${s}`).toBe(best);
      expect(vals.filter((v) => v === best)).toHaveLength(1);
      for (const x of o) if (x.id !== q.answer) expect(q.explain.perOption![x.id]).toBeTruthy();
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('value-extreme', s).payload) + make('value-extreme', s).prompt);
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('grayscale-match', () => {
  it('the correct option is the colour picture converted to grey; the others differ', () => {
    for (let s = 1; s <= 80; s++) {
      const q = make('grayscale-match', s, 1 + (s % 5));
      const p = q.payload as Opts & { reference: ImageRef };
      const ref = renderImage({ ...p.reference, params: { ...(p.reference.params as object), grey: true } });
      const imgs = p.options.map((o) => renderImage(o.image));
      const same = (a: typeof ref, b: typeof ref) => a.data.every((v, i) => Math.abs(v - b.data[i]!) <= 1);
      expect(imgs.filter((i) => same(i, ref)).length, `seed ${s}`).toBe(1);
      expect(same(imgs[Number(q.answer)]!, ref)).toBe(true);
    }
  });
});

describe('grayscale-match options are visibly different', () => {
  it('every pair of grey options differs by at least 8 points of lightness in some bar, at every level', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make('grayscale-match', s, 1 + (s % 5));
      const imgs = (q.payload as Opts).options.map((o) => renderImage(o.image));
      for (let a = 0; a < imgs.length; a++) for (let b = a + 1; b < imgs.length; b++) {
        let worst = 0;
        for (let i = 0; i < imgs[a]!.data.length; i += 4) worst = Math.max(worst, Math.abs(oklabL([imgs[a]!.data[i]!, imgs[a]!.data[i + 1]!, imgs[a]!.data[i + 2]!]) - oklabL([imgs[b]!.data[i]!, imgs[b]!.data[i + 1]!, imgs[b]!.data[i + 2]!])));
        expect(worst, `seed ${s}: options ${a} and ${b}`).toBeGreaterThan(0.08);
      }
    }
  });
});

describe('the grey view', () => {
  it('greyBuffer keeps lightness, drops hue and leaves transparent pixels alone', () => {
    const b = new PixelBuffer(2, 1); b.set(0, 0, [255, 255, 0]); b.set(1, 0, [0, 0, 255], 0);
    const g = greyBuffer(b);
    const px = g.get(0, 0);
    expect(px.rgb[0]).toBe(px.rgb[1]); expect(px.rgb[1]).toBe(px.rgb[2]);
    expect(Math.abs(oklabL(px.rgb) - oklabL([255, 255, 0]))).toBeLessThan(0.01);
    expect(g.get(1, 0).a).toBe(0);
  });
  it('the four value drills offer it, and the slider shows a reference ladder', () => {
    for (const id of ['value-extreme', 'value-order', 'grayscale-match', 'slider-luminance']) expect(make(id, 3).greyAid, id).toBe(true);
    const p = make('slider-luminance', 5).payload as { ladder: { value: number }[]; grey: string };
    expect(p.ladder.map((l) => l.value)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(p.grey).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('readability-ab', () => {
  it('the answer has the larger value gap between shape and background', () => {
    for (let s = 1; s <= 100; s++) {
      const q = make('readability-ab', s, 1 + (s % 5));
      const gap = (o: { image: ImageRef }) => { const p = o.image.params as { bg: string; fg: string }; return Math.abs(valueOf(p.bg) - valueOf(p.fg)); };
      const [a, b] = (q.payload as Opts).options;
      const [good, bad] = (q.answer as { pick: string }).pick === '0' ? [a!, b!] : [b!, a!];
      expect(gap(good), `seed ${s}`).toBeGreaterThan(gap(bad) + 0.15);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('readability-ab', s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('value-order', () => {
  type Items = { items: { id: string; image: ImageRef }[] };
  it('the answer sorts the swatches by true OKLab value in the direction asked, with a gap, and explains every item', () => {
    for (let s = 1; s <= 150; s++) {
      const q = make('value-order', s, 1 + (s % 5));
      const items = (q.payload as Items).items;
      const vals = (q.answer as string[]).map((id) => valueOf(swatch(items.find((i) => i.id === id)!.image)));
      const dark = q.prompt.includes('darkest to lightest');
      for (let i = 1; i < vals.length; i++) expect(dark ? vals[i]! > vals[i - 1]! : vals[i]! < vals[i - 1]!, `seed ${s}`).toBe(true);
      expect(items.length).toBe(vals.length);
      for (const it of items) expect(q.explain.perOption![it.id]).toBeTruthy();
    }
  });
  it('checks the order exactly, and the misplaced items are the ones explained', async () => {
    const { questionTypes } = await import('../src/core/registry');
    await import('../src/questions');
    const { misplaced } = await import('../src/questions/order');
    const q = make('value-order', 7);
    const a = q.answer as string[], swapped = [a[1]!, a[0]!, ...a.slice(2)];
    const def = questionTypes.get('order');
    expect(def.check(q, a)).toBe(true);
    expect(def.check(q, swapped)).toBe(false);
    expect(misplaced(a, swapped)).toEqual([a[1], a[0]]);
  });
  it('gives at least 1,000 distinct questions over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) { const q = make('value-order', s); seen.add(JSON.stringify(q.payload) + q.prompt); }
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('slider-luminance', () => {
  it('the answer is the true OKLab value in percent; check accepts within tolerance only', async () => {
    const { questionTypes } = await import('../src/core/registry');
    await import('../src/questions');
    const def = questionTypes.get('slider-estimate');
    for (let s = 1; s <= 150; s++) {
      const q = make('slider-luminance', s, 1 + (s % 5));
      const p = q.payload as { image: ImageRef; tolerance: number };
      expect(q.answer).toBe(Math.round(valueOf(swatch(p.image)) * 100));
      expect(def.check(q, q.answer)).toBe(true);
      expect(def.check(q, (q.answer as number) + p.tolerance)).toBe(true);
      expect(def.check(q, (q.answer as number) + p.tolerance + 1)).toBe(false);
      expect(def.check(q, 'x')).toBe(false);
    }
  });
  it('varies enough: at least 1,000 distinct questions over 1,000 seeds', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 1000; s++) seen.add(JSON.stringify(make('slider-luminance', s).payload));
    expect(seen.size).toBeGreaterThanOrEqual(1000);
  });
});

describe('compare-ab', () => {
  const def = questionTypes.get('compare-ab');
  it('needs both the right version and the right reason; wrong parts are explained', () => {
    const q = make('readability-ab', 3);
    const a = q.answer as { pick: string; why: string };
    const other = a.pick === '0' ? '1' : '0';
    expect(def.check(q, a)).toBe(true);
    expect(def.check(q, { pick: other, why: 'value' })).toBe(false);
    expect(def.check(q, { pick: a.pick, why: 'hue' })).toBe(false);
    expect(def.check(q, { pick: a.pick })).toBe(false);
    expect(def.check(q, null)).toBe(false);
    expect(def.choiceKeys!(q, { pick: other, why: 'hue' })).toEqual([other, 'hue']);
    expect(def.choiceKeys!(q, a)).toEqual([]);
    for (const k of def.choiceKeys!(q, { pick: other, why: 'saturation' })) expect(q.explain.perOption![k]).toBeTruthy();
  });
  it('shuffles the reasons but always offers the right one', () => {
    const orders = new Set<string>();
    for (let s = 1; s <= 40; s++) {
      const rs = (make('readability-ab', s).payload as { reasons: { id: string }[] }).reasons.map((r) => r.id);
      expect(rs).toContain('value');
      orders.add(rs.join());
    }
    expect(orders.size).toBeGreaterThan(3);
  });
});

describe('lesson figure options (chips grey rows, lit-form crop and terminator mark)', () => {
  it('greyBelow adds a second row of greys under each chip', async () => {
    const { renderChips } = await import('../src/render/chips');
    const { greyHex } = await import('../src/render/value');
    const { hexToRgb } = await import('../src/render/colour');
    const one = renderChips({ colours: ['#ffff00', '#0000ff'], chipW: 4, chipH: 4, gap: 1 });
    const two = renderChips({ colours: ['#ffff00', '#0000ff'], chipW: 4, chipH: 4, gap: 1, greyBelow: true });
    expect(two.height).toBeGreaterThan(one.height);
    expect(two.get(4, 2 + 4 + 1 + 1).rgb).toEqual(hexToRgb(greyHex('#ffff00')));
  });
  it('lit-form crop returns the requested size and the terminator mark paints red dots', async () => {
    const { renderLitForm } = await import('../src/render/lesson-figures');
    const crop = renderLitForm({ form: 'sphere', lamp: 'top-left', crop: [12, 10, 16, 16] });
    expect([crop.width, crop.height]).toEqual([16, 16]);
    const marked = renderLitForm({ form: 'sphere', lamp: 'top-left', mark: 'terminator' });
    const plain = renderLitForm({ form: 'sphere', lamp: 'top-left' });
    let red = 0, changed = 0;
    for (let y = 0; y < marked.height; y++) for (let x = 0; x < marked.width; x++) {
      const m = marked.get(x, y).rgb, q = plain.get(x, y).rgb;
      if (m[0] === 255 && m[1] === 48 && m[2] === 48) red++;
      if (m.join() !== q.join()) changed++;
    }
    expect(red).toBeGreaterThan(8);
    expect(changed).toBe(red);
  });
});
