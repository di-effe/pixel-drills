import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import type { ClickPixelAnswer, ClickPixelPayload } from '../src/questions/click-pixel';
import { renderImage, type ImageRef } from '../src/render/image-ref';
import { MIXED_SCENE, PATTERN_IDS, rotateCells, SCALED_SPRITE, renderMixedScene, resample, spriteCells, SPRITE_IDS, type MixedSceneParams } from '../src/render/medium';

const make = (id: string, seed: number, difficulty = 3) => generators.get(id)(createRng(seed), { seed, difficulty }, { source: 'test' });
const diffs = [1, 2, 3, 4, 5];
type Opt = { id: string; image: ImageRef };
const opts = (q: { payload: unknown }) => (q.payload as { options: Opt[] }).options;
const distinct = (id: string) => {
  const seen = new Set<string>();
  for (let s = 1; s <= 1000; s++) { const q = make(id, s, diffs[s % 5]); seen.add(JSON.stringify([q.prompt, q.payload])); }
  return seen.size;
};

/** Width of each art pixel along the middle row of a nearest-neighbour resize: the run lengths of source columns. */
function columnWidths(w: number, factor: number): number[] {
  const cells = [Array.from({ length: w }, (_, x) => `#${(x * 20).toString(16).padStart(2, '0')}0000`)];
  const row = resample(cells, factor, false, '#000000')[0]!;
  const runs: number[] = [];
  row.forEach((c, i) => { if (i > 0 && c[0] === row[i - 1]![0]) runs[runs.length - 1]!++; else runs.push(1); });
  return runs;
}

describe('medium renderers', () => {
  it('a quarter turn keeps every pixel; a 30 degree turn doubles some and loses others', () => {
    const cells = spriteCells('key', 40);
    const count = (g: (string | null)[][]) => { const m = new Map<string, number>(); g.flat().forEach((c) => c && m.set(c, (m.get(c) ?? 0) + 1)); return [...m.entries()].sort().join(); };
    expect(count(rotateCells(cells, 90))).toBe(count(cells));
    expect(rotateCells(rotateCells(cells, 90), 270)).toEqual(cells);
    expect(count(rotateCells(cells, 30))).not.toBe(count(cells));
  });
  it('a whole-number scale gives every art pixel the same width; a fractional one does not', () => {
    expect(new Set(columnWidths(8, 3))).toEqual(new Set([3]));
    expect(new Set(columnWidths(8, 2.5))).toEqual(new Set([2, 3]));
    expect(new Set(columnWidths(8, 3.25)).size).toBe(2);
  });
  it('smoothing adds colours that are not in the sprite', () => {
    const cells = spriteCells('coin', 40);
    const colours = (px: readonly (readonly number[])[][]) => new Set(px.flat().map((c) => c.join(',')));
    expect(colours(resample(cells, 3, false, '#000000')).size).toBeLessThanOrEqual(6);
    expect(colours(resample(cells, 2.5, true, '#000000')).size).toBeGreaterThan(20);
  });
  it('every sprite is 8x8 and renders; patterns have one-pixel stripes', () => {
    for (const id of PATTERN_IDS) expect(new Set(spriteCells(id, 0)[1]!.slice(0, 6)).size).toBeGreaterThan(1);
    for (const id of SPRITE_IDS) {
      expect(spriteCells(id, 0).length).toBe(8);
      expect(spriteCells(id, 0).every((r) => r.length === 8)).toBe(true);
      expect(renderImage({ renderer: SCALED_SPRITE, params: { sprite: id, factor: 2 } }).width).toBe(18);
    }
  });
});

describe('scale-crisp-pick', () => {
  it('only the answer is a whole-number, unsmoothed scale; no option shrinks the sprite; every other option is explained', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make('scale-crisp-pick', s, diffs[s % 5]);
      const os = opts(q);
      expect(os.length).toBe(3);
      for (const o of os) {
        const p = o.image.params as { factor: number; smooth: boolean };
        expect(Number.isInteger(p.factor) && !p.smooth, `seed ${s} ${o.id}`).toBe(o.id === q.answer);
        expect(p.factor).toBeGreaterThanOrEqual(1);
        if (o.id !== q.answer && !p.smooth) expect(p.factor).toBeGreaterThan(1);
        if (o.id !== q.answer) expect(q.explain.perOption![o.id]).toBeTruthy();
      }
    }
  });
  it('shows the 1x original; levels 1-2 use a patterned sprite with clearly uneven stripes in the fractional option', () => {
    for (let s = 1; s <= 200; s++) {
      const d = diffs[s % 5]!, q = make('scale-crisp-pick', s, d);
      const ref = (q.payload as { reference: ImageRef }).reference.params as { sprite: string; factor: number };
      expect(ref.factor).toBe(1);
      if (d > 2) continue;
      expect(PATTERN_IDS).toContain(ref.sprite);
      const f = (opts(q).find((o) => o.id === 'fractional')!.image.params as { factor: number }).factor;
      const w = columnWidths(8, f);
      expect(Math.max(...w) / Math.min(...w), `seed ${s} factor ${f}`).toBeGreaterThanOrEqual(1.5);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => expect(distinct('scale-crisp-pick')).toBeGreaterThanOrEqual(1000));
});

describe('scale-fit', () => {
  it('the answer is right, the options are distinct, and each wrong option is explained', () => {
    for (let s = 1; s <= 300; s++) {
      const q = make('scale-fit', s, diffs[s % 5]);
      const p = q.payload as { options: { id: string; text: string }[] };
      expect(p.options.length).toBeGreaterThanOrEqual(3);
      expect(new Set(p.options.map((o) => o.text)).size).toBe(p.options.length);
      for (const o of p.options) if (o.id !== q.answer) expect(q.explain.perOption![o.id], `seed ${s} ${o.id}`).toBeTruthy();
      const d = q.provenance.params as Record<string, number | string>;
      const ans = p.options.find((o) => o.id === q.answer)!.text;
      if (d.kind === 'largest-scale') {
        const [w, h, W, H] = [d.w, d.h, d.W, d.H] as number[];
        const k = Number(ans.replace('x', ''));
        expect(w! * k).toBeLessThanOrEqual(W!); expect(h! * k).toBeLessThanOrEqual(H!);
        expect(w! * (k + 1) > W! || h! * (k + 1) > H!).toBe(true);
      } else if (d.kind === 'leftover') {
        expect(Number(ans)).toBe((d.W as number) - (d.w as number) * (d.k as number));
        expect((d.h as number) * (d.k as number)).toBeLessThanOrEqual(d.H as number);
      } else if (d.kind === 'tiles-across') {
        const n = Number(ans);
        expect(n * (d.t as number)).toBeLessThanOrEqual(d.size as number);
        expect((n + 1) * (d.t as number)).toBeGreaterThan(d.size as number);
        expect(d.size).toBe(d.down ? d.h : d.w);
      } else {
        expect(Number(ans)).toBe((d.n as number) * (d.k as number));
        expect(d.n).toBe(d.tall ? d.sh : d.sw);
      }
    }
  });
  it('at difficulty 5 the width alone usually gives the wrong scale (the height limits)', () => {
    let trap = 0;
    for (let s = 1; s <= 100; s++) {
      const d = make('scale-fit', s, 5).provenance.params as Record<string, number>;
      if (d.k === undefined) continue;
      if (Math.floor(d.W! / d.w!) !== Math.floor(Math.min(d.W! / d.w!, d.H! / d.h!))) trap++;
    }
    expect(trap).toBeGreaterThan(80);
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => expect(distinct('scale-fit')).toBeGreaterThanOrEqual(1000));
});

describe('mixed-pixels-spot', () => {
  it('exactly one sprite has a different scale; the answer region is that sprite and nothing else', () => {
    for (let s = 1; s <= 200; s++) {
      const q = make('mixed-pixels-spot', s, diffs[s % 5]);
      const p = q.payload as ClickPixelPayload, a = q.answer as ClickPixelAnswer;
      const scene = p.image.params as MixedSceneParams;
      expect(p.image.renderer).toBe(MIXED_SCENE);
      const ks = scene.sprites.map((sp) => sp.k);
      const odd = ks.findIndex((k) => ks.filter((x) => x === k).length === 1);
      expect(odd, `seed ${s}`).toBeGreaterThanOrEqual(0);
      expect(ks.filter((k) => k !== ks[odd]).length).toBe(ks.length - 1);
      for (const px of a.regions[0]!) expect(p.labels!.keys[p.labels!.cells[px.y * p.labels!.w + px.x]!]).toBe(`s${odd}`);
      for (const key of p.labels!.keys) if (key !== `s${odd}`) expect(q.explain.perOption![key]).toBeTruthy();
      expect(renderMixedScene(scene).width).toBe(scene.w);
    }
  });
  it('produces >= 1,000 distinct outputs over 1,000 seeds', () => expect(distinct('mixed-pixels-spot')).toBeGreaterThanOrEqual(1000));
});
