import type { PixelImage } from '../../core/registry';
import { isOpaque } from './palette';

export interface Region {
  pixels: { x: number; y: number }[];
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

/**
 * Separate objects: groups of touching opaque pixels of any colour (8-connectivity), largest first.
 * This is what `regions: auto` means for multi-form exercises. Forms that touch merge into one region.
 */
export function opaqueRegions(img: PixelImage, minPixels = 1): Region[] {
  const seen = new Uint8Array(img.width * img.height);
  const out: Region[] = [];
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    if (seen[y * img.width + x] || !isOpaque(img, x, y)) continue;
    const r: Region = { pixels: [], bbox: { x0: x, y0: y, x1: x, y1: y } };
    const stack: [number, number][] = [[x, y]];
    seen[y * img.width + x] = 1;
    while (stack.length) {
      const [px, py] = stack.pop()!;
      r.pixels.push({ x: px, y: py });
      const b = r.bbox;
      b.x0 = Math.min(b.x0, px); b.x1 = Math.max(b.x1, px); b.y0 = Math.min(b.y0, py); b.y1 = Math.max(b.y1, py);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = px + dx, ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= img.width || ny >= img.height || seen[ny * img.width + nx] || !isOpaque(img, nx, ny)) continue;
        seen[ny * img.width + nx] = 1;
        stack.push([nx, ny]);
      }
    }
    if (r.pixels.length >= minPixels) out.push(r);
  }
  return out.sort((a, b) => b.pixels.length - a.pixels.length);
}

/** A copy of the image with everything outside the region made transparent, so analysis sees one object. */
export function isolate(img: PixelImage, region: Region): PixelImage {
  const data = new Uint8ClampedArray(img.data.length);
  for (const { x, y } of region.pixels) {
    const i = (y * img.width + x) * 4;
    data.set(img.data.subarray(i, i + 4), i);
  }
  return { width: img.width, height: img.height, data };
}
