import type { PixelImage } from '../../core/registry';
import { hexAt } from './palette';

export interface Cluster {
  hex: string;
  /** Pixel coordinates, in scan order. */
  pixels: { x: number; y: number }[];
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Groups of touching opaque pixels of the same colour. 4-connectivity by default; pass 8 to count diagonals. */
export function connectedComponents(img: PixelImage, connectivity: 4 | 8 = 4): Cluster[] {
  const seen = new Uint8Array(img.width * img.height);
  const steps = connectivity === 8 ? N8 : N4;
  const out: Cluster[] = [];
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const hex = hexAt(img, x, y);
    if (!hex || seen[y * img.width + x]) continue;
    const cluster: Cluster = { hex, pixels: [], bbox: { x0: x, y0: y, x1: x, y1: y } };
    const stack = [[x, y]] as [number, number][];
    seen[y * img.width + x] = 1;
    while (stack.length) {
      const [px, py] = stack.pop()!;
      cluster.pixels.push({ x: px, y: py });
      const b = cluster.bbox;
      b.x0 = Math.min(b.x0, px); b.x1 = Math.max(b.x1, px); b.y0 = Math.min(b.y0, py); b.y1 = Math.max(b.y1, py);
      for (const [dx, dy] of steps) {
        const nx = px + dx, ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= img.width || ny >= img.height || seen[ny * img.width + nx]) continue;
        if (hexAt(img, nx, ny) !== hex) continue;
        seen[ny * img.width + nx] = 1;
        stack.push([nx, ny]);
      }
    }
    cluster.pixels.sort((a, b) => a.y - b.y || a.x - b.x);
    out.push(cluster);
  }
  return out;
}

/**
 * Orphan pixels: an opaque pixel whose colour differs from all of its 8 neighbours (CLAUDE.md §4.4).
 * Transparent neighbours count as different, so a lone pixel floating in empty space is an orphan too.
 * Neighbours outside the image are ignored, so a pixel in a corner is judged by the neighbours it has.
 */
export function orphanPixels(img: PixelImage): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const hex = hexAt(img, x, y);
    if (!hex) continue;
    if (N8.every(([dx, dy]) => hexAt(img, x + dx, y + dy) !== hex)) out.push({ x, y });
  }
  return out;
}
