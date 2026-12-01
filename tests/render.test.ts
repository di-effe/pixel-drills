import { describe, expect, it } from 'vitest';
import { PixelBuffer } from '../src/render/buffer';
import { hexToRgb, hsvToRgb, oklabL, rgbToHex, rgbToHsv } from '../src/render/colour';
import { buildRamp, rampFromHex } from '../src/render/ramp';

describe('colour', () => {
  it('hex round-trips', () => expect(rgbToHex(hexToRgb('#a1b2c3'))).toBe('#a1b2c3'));
  it('hsv round-trips', () => {
    for (const hex of ['#ff0000', '#00ff80', '#3355aa', '#808080']) {
      expect(rgbToHex(hsvToRgb(rgbToHsv(hexToRgb(hex))))).toBe(hex);
    }
  });
  it('oklab L: black 0, white 1, yellow lighter than blue', () => {
    expect(oklabL([0, 0, 0])).toBeCloseTo(0, 3);
    expect(oklabL([255, 255, 255])).toBeCloseTo(1, 2);
    expect(oklabL(hexToRgb('#ffff00'))).toBeGreaterThan(oklabL(hexToRgb('#0000ff')));
  });
  it('rejects bad hex', () => expect(() => hexToRgb('red')).toThrow());
});

describe('PixelBuffer', () => {
  it('sets, gets and ignores out-of-bounds writes', () => {
    const b = new PixelBuffer(3, 2);
    b.set(1, 1, [10, 20, 30]);
    b.set(9, 9, [1, 1, 1]);
    expect(b.get(1, 1)).toEqual({ rgb: [10, 20, 30], a: 255 });
    expect(b.get(0, 0).a).toBe(0);
    expect(b.get(-1, 0).a).toBe(0);
  });
  it('scales by integers with no blending', () => {
    const b = new PixelBuffer(2, 1);
    b.set(0, 0, [255, 0, 0]); b.set(1, 0, [0, 0, 255]);
    const s = b.scaled(3);
    expect(s.width).toBe(6);
    expect(s.get(2, 2).rgb).toEqual([255, 0, 0]);
    expect(s.get(3, 0).rgb).toEqual([0, 0, 255]);
    expect(() => b.scaled(1.5)).toThrow();
  });
});

describe('ramp', () => {
  it('builds monotonic-in-value ramps', () => {
    const r = buildRamp({ base: hexToRgb('#c0392b'), steps: 5, hueShift: 15 });
    expect(r).toHaveLength(5);
    const ls = r.map(oklabL);
    for (let i = 1; i < ls.length; i++) expect(ls[i]!).toBeGreaterThan(ls[i - 1]!);
  });
  it('hue shift moves ends in opposite directions', () => {
    const r = buildRamp({ base: hexToRgb('#40a040'), steps: 3, hueShift: 20 });
    const hs = r.map((c) => rgbToHsv(c)[0]);
    expect(hs[0]!).toBeLessThan(hs[1]!);
    expect(hs[2]!).toBeGreaterThan(hs[1]!);
  });
  it('rampFromHex parses', () => expect(rampFromHex(['#000000', '#ffffff'])[1]).toEqual([255, 255, 255]));
});
