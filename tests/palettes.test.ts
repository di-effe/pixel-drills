import { describe, expect, it } from 'vitest';
import { loadContent } from '../src/core/content';
import { gplFileName, toGpl } from '../src/core/palette-file';
import { oklabL } from '../src/render/colour';
import { hexToRgb } from '../src/render/colour';

const drills = loadContent(process.cwd()).palettes.map((p) => p.palette).filter((p) => /^Drills (Vivid|Soft|Muted|Night) \d+$/.test(p.name));

describe('ready-made palettes', () => {
  it('has four styles in four sizes, every colour distinct, size matching the name', () => {
    expect(drills).toHaveLength(16);
    for (const p of drills) {
      expect(p.colours).toHaveLength(Number(p.name.split(' ')[2]));
      expect(new Set(p.colours.map((c) => c.toLowerCase())).size).toBe(p.colours.length);
      expect(p.licence).toBe('CC BY-SA 4.0');
    }
  });
  it('keeps every neutral and every ramp rising in lightness', () => {
    const layout: Record<number, [number, number]> = { 8: [2, 3], 16: [4, 4], 32: [4, 4], 64: [4, 6] };
    for (const p of drills) {
      const size = Number(p.name.split(' ')[2]);
      const [n, steps] = layout[size]!;
      const l = p.colours.map((c) => oklabL(hexToRgb(c)));
      for (let i = 1; i < n; i++) expect(l[i]!).toBeGreaterThan(l[i - 1]!);
      for (let r = n; r < size; r += steps) for (let i = r + 1; i < r + steps; i++) expect(l[i]! - l[i - 1]!).toBeGreaterThan(0.04);
    }
  });
});

describe('GIMP palette file', () => {
  it('writes the header and one RGB row per colour', () => {
    const t = toGpl({ name: 'Test 2', colours: ['#ff0080', '#000000'] });
    expect(t.split('\n').slice(0, 4)).toEqual(['GIMP Palette', 'Name: Test 2', 'Columns: 8', '#']);
    expect(t).toContain('255   0 128\t#ff0080 (1)');
    expect(gplFileName('Drills Vivid 16')).toBe('drills-vivid-16.gpl');
  });
});
