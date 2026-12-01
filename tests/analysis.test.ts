import { describe, expect, it } from 'vitest';
import type { PixelImage } from '../src/core/registry';
import { colourCount, extractPalette } from '../src/graders/analysis/palette';
import { connectedComponents, orphanPixels } from '../src/graders/analysis/clusters';

/** ASCII to image: '.' transparent, other characters map through `colours`. */
function img(rows: string[], colours: Record<string, string> = { a: '#ff0000', b: '#00ff00', c: '#0000ff' }): PixelImage {
  const h = rows.length, w = rows[0]!.length;
  const data = new Uint8ClampedArray(w * h * 4);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const i = (y * w + x) * 4;
    if (ch === '.') return;
    const hex = colours[ch]!;
    data[i] = parseInt(hex.slice(1, 3), 16); data[i + 1] = parseInt(hex.slice(3, 5), 16); data[i + 2] = parseInt(hex.slice(5, 7), 16); data[i + 3] = 255;
  }));
  return { width: w, height: h, data };
}

describe('palette', () => {
  const im = img(['aab', 'a..', 'ccc']);
  it('counts colours ignoring transparency, most used first', () => {
    expect(extractPalette(im)).toEqual([
      { hex: '#ff0000', count: 3 }, { hex: '#0000ff', count: 3 }, { hex: '#00ff00', count: 1 },
    ].sort((p, q) => q.count - p.count || p.hex.localeCompare(q.hex)));
    expect(colourCount(im)).toBe(3);
  });
  it('treats low-alpha pixels as transparent', () => {
    const faint = img(['a']); faint.data[3] = 10;
    expect(colourCount(faint)).toBe(0);
  });
});

describe('connectedComponents', () => {
  const im = img(['aa.a', '.a..', 'b..a']);
  it('4-connectivity splits diagonal neighbours', () => {
    const cs = connectedComponents(im, 4).filter((c) => c.hex === '#ff0000');
    expect(cs.map((c) => c.pixels.length).sort()).toEqual([1, 1, 3]);
  });
  it('8-connectivity joins diagonal neighbours', () => {
    const cs = connectedComponents(img(['a.', '.a']), 8);
    expect(cs).toHaveLength(1);
    expect(cs[0]!.bbox).toEqual({ x0: 0, y0: 0, x1: 1, y1: 1 });
  });
});

describe('orphanPixels', () => {
  it('finds a pixel unlike all 8 neighbours', () => {
    expect(orphanPixels(img(['aaa', 'aba', 'aaa']))).toEqual([{ x: 1, y: 1 }]);
  });
  it('a diagonal touch with the same colour is not an orphan', () => {
    expect(orphanPixels(img(['a..', '.a.', '..a']))).toEqual([]);
  });
  it('a lone pixel in empty space is an orphan; a 1-px line is not', () => {
    expect(orphanPixels(img(['...', '.a.', '...']))).toEqual([{ x: 1, y: 1 }]);
    expect(orphanPixels(img(['aaaa']))).toEqual([]);
  });
  it('edge and corner pixels are judged by the neighbours they have', () => {
    expect(orphanPixels(img(['ba', 'aa']))).toEqual([{ x: 0, y: 0 }]);
  });
});
