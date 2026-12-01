import { describe, expect, it } from 'vitest';
import '../src/generators';
import { renderers } from '../src/core/registry';
import { renderImage } from '../src/render/image-ref';

const colours = (img: { width: number; height: number; get(x: number, y: number): { rgb: readonly number[] } }): number => {
  const s = new Set<string>();
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) s.add(img.get(x, y).rgb.join(','));
  return s.size;
};

describe('friendly lesson renderers', () => {
  const cases: [string, Record<string, unknown>][] = [
    ['pixel-art', { art: ['.xx.', 'xyyx', '.xx.'], palette: { x: '#ff0000', y: '#00ff00' } }],
    ['lit-form', { form: 'sphere', lamp: 'top-left' }], ['lit-form', { form: 'cube', lamp: 3, tones: 3 }], ['lit-form', { form: 'torus', lamp: 'right', error: 'pillow' }],
    ['outline-form', { form: 'sphere', lamp: 'top-left', style: 'selout', outlineLamp: 'bottom-right' }],
    ['crate', { view: 'isometric' }], ['crate', { view: 'side', silhouette: true }],
    ['character', { heads: 4, view: 'front' }], ['character', { heads: 7, view: 'side', silhouette: true }],
    ['dither', { pattern: 'bayer4', coverage: 0.25 }], ['dither', { gradient: 'bayer4', w: 24, h: 8 }],
    ['aa-disc', { d: 10, mode: 'aa' }], ['aa-disc', { d: 10, mode: 'blur' }], ['aa-disc', { d: 10, mode: 'wrong' }],
    ['clusters', { kind: 'clean' }], ['clusters', { kind: 'noise' }], ['clusters', { kind: 'speckle' }],
    ['material', { id: 'wood' }], ['material', { id: 'brick' }], ['material', { id: 'grass' }], ['material', { id: 'water' }],
    ['tile-repeat', {}], ['tile-repeat', { seam: true }],
    ['ui-frame', { mode: 'nine' }], ['ui-frame', { mode: 'stretch' }], ['ui-frame', { mode: 'tile' }],
    ['hills', { mode: 'depth' }], ['hills', { mode: 'flipped' }], ['hills', { mode: 'fog', sky: '#101830', near: '#233050' }], ['hills', { mode: 'single', near: '#169e43', hero: '#e04638', grey: true }],
    ['bounce-frames', {}], ['bounce-frames', { spacing: 'constant', squash: false }],
    ['pixel-text', { text: '1234', outline: true }], ['pixel-text', { text: '90', on: 'busy' }],
  ];
  it.each(cases)('%s renders a non-empty image', (id, params) => {
    expect(renderers.has(id)).toBe(true);
    const img = renderImage({ renderer: id, params });
    expect(img.width).toBeGreaterThan(2); expect(img.height).toBeGreaterThan(2);
    expect(colours(img)).toBeGreaterThanOrEqual(2);
  });
  it('is deterministic for fixed params', () => {
    for (const [id, params] of cases) expect(renderImage({ renderer: id, params }).data).toEqual(renderImage({ renderer: id, params }).data);
  });
  it('silhouette leaves exactly two colours: the stage and one flat ink', () => {
    expect(colours(renderImage({ renderer: 'character', params: { heads: 4, view: 'front', silhouette: true } }))).toBe(2);
    expect(colours(renderImage({ renderer: 'pixel-art', params: { art: ['xy'], palette: { x: '#ff0000', y: '#00ff00' }, silhouette: true } }))).toBe(2);
  });
  it('pixel-art repeats as tiles', () => {
    const one = renderImage({ renderer: 'pixel-art', params: { art: ['xy'], palette: { x: '#ff0000', y: '#00ff00' }, pad: 0 } });
    const rep = renderImage({ renderer: 'pixel-art', params: { art: ['xy'], palette: { x: '#ff0000', y: '#00ff00' }, pad: 0, repeat: [3, 2] } });
    expect([one.width, one.height, rep.width, rep.height]).toEqual([2, 1, 6, 2]);
  });
});
