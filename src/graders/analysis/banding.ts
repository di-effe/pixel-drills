import type { PixelImage } from '../../core/registry';
import { isOpaque } from './palette';
import { valueAt } from './value';

type Box = { x0: number; y0: number; x1: number; y1: number };

/**
 * Banding score, 0..1 (CLAUDE.md §4.4): how much of the brightness variation is explained by
 * distance from the outline alone.
 * Rings of equal distance from the edge are the bands that run parallel to the outline.
 * Correct shading crosses those rings (the lit side is bright, the far side dark), so the
 * score is near 0. Banding makes each ring one flat colour, so the score is high.
 * Pillow shading scores very high too; the `pillow` grader tells those two apart.
 * Heuristic, measured on the renderer's forms: clean sphere/torus/cylinder 0.00-0.08, banded 0.26-0.76,
 * pillow 0.91. Unreliable on cones (clean up to 0.27) and cubes (banded can be 0.07).
 * Judges the opaque pixels of one object: pass a region when there are several.
 */
export function bandingScore(img: PixelImage, region?: Box): number {
  const x0 = region?.x0 ?? 0, y0 = region?.y0 ?? 0, x1 = region?.x1 ?? img.width - 1, y1 = region?.y1 ?? img.height - 1;
  const w = img.width;
  const op = (x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && isOpaque(img, x, y);
  const dist = new Int32Array(w * img.height).fill(-1);
  const queue: number[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (op(x, y) && (!op(x - 1, y) || !op(x + 1, y) || !op(x, y - 1) || !op(x, y + 1))) { dist[y * w + x] = 0; queue.push(y * w + x); }
  }
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!, x = p % w, y = Math.floor(p / w);
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) {
      if (op(nx, ny) && dist[ny * w + nx] === -1) { dist[ny * w + nx] = dist[p]! + 1; queue.push(ny * w + nx); }
    }
  }
  // The outline itself (distance 0) is one colour by design, so only the inside counts.
  const rings = new Map<number, number[]>();
  const all: number[] = [];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!, d = dist[p]!;
    if (d < 1) continue;
    const v = valueAt(img, p % w, Math.floor(p / w))!;
    all.push(v);
    const ring = rings.get(d);
    if (ring) ring.push(v); else rings.set(d, [v]);
  }
  if (all.length < 4) return 0;
  const mean = all.reduce((s, v) => s + v, 0) / all.length;
  const total = all.reduce((s, v) => s + (v - mean) ** 2, 0);
  if (total < 1e-9) return 0;
  let between = 0;
  for (const ring of rings.values()) {
    const m = ring.reduce((s, v) => s + v, 0) / ring.length;
    between += ring.length * (m - mean) ** 2;
  }
  return Math.min(1, between / total);
}
