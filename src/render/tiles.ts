import type { Rng } from '../core/rng';
import { blank, type Grid } from './clusters';

/**
 * Tile drills for module M11. A tile is a Grid (0 base, 1 accent, 2 seam colour) drawn with the `cluster-art` renderer.
 * Seamless tiles are built on a torus: clusters wrap around the edges, so the right edge continues into the left edge
 * and the bottom into the top. A broken tile has one column and one row overwritten in the seam colour.
 */
const N8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const;
const wrap = (v: number, n: number): number => ((v % n) + n) % n;

/** A tile of `count` clusters of 3..`maxSize` accent pixels. Clusters wrap around the tile edges and never touch each other. */
export function wrappedTile(rng: Rng, n: number, count: number, maxSize: number): Grid {
  const g = blank(n, n);
  let made = 0;
  for (let tries = 0; made < count && tries < count * 12; tries++) {
    const size = rng.int(3, maxSize);
    const cells: [number, number][] = [[rng.int(0, n - 1), rng.int(0, n - 1)]];
    const mine = new Set<number>([cells[0]![1] * n + cells[0]![0]]);
    const free = (x: number, y: number) => g[y]![x] === 0 && N8.every(([dx, dy]) => { const nx = wrap(x + dx!, n), ny = wrap(y + dy!, n); return g[ny]![nx] === 0 || mine.has(ny * n + nx); });
    if (!free(cells[0]![0], cells[0]![1])) continue;
    while (cells.length < size) {
      const opts: [number, number][] = [];
      for (const [cx, cy] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const x = wrap(cx + dx, n), y = wrap(cy + dy, n);
        if (!mine.has(y * n + x) && free(x, y)) opts.push([x, y]);
      }
      if (!opts.length) break;
      const [x, y] = rng.pick(opts);
      cells.push([x, y]); mine.add(y * n + x);
    }
    if (cells.length < size) continue;
    for (const [x, y] of cells) g[y]![x] = 1;
    made++;
  }
  return g;
}

/** The tile with its last column and last row painted in the seam colour (value 2): a visible join when repeated. */
export function withSeam(g: Grid): Grid {
  const n = g.length;
  return g.map((row, y) => row.map((v, x) => (x === n - 1 || y === n - 1 ? 2 : v)));
}

/** `nx` by `ny` copies of the tile. */
export const repeatGrid = (g: Grid, nx: number, ny: number): Grid =>
  Array.from({ length: g.length * ny }, (_, y) => Array.from({ length: g[0]!.length * nx }, (_, x) => g[y % g.length]![x % g[0]!.length]!));

/** Largest 4-connected accent cluster in the tile, counted on the torus (so a wrapped cluster counts once). */
export function largestCluster(g: Grid): number {
  const n = g.length, seen = new Set<number>();
  let best = 0;
  for (let s = 0; s < n * n; s++) {
    if (seen.has(s) || g[Math.floor(s / n)]![s % n] !== 1) continue;
    let size = 0;
    const stack = [s]; seen.add(s);
    while (stack.length) {
      const c = stack.pop()!; size++;
      const x = c % n, y = Math.floor(c / n);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const k = wrap(y + dy, n) * n + wrap(x + dx, n);
        if (!seen.has(k) && g[Math.floor(k / n)]![k % n] === 1) { seen.add(k); stack.push(k); }
      }
    }
    best = Math.max(best, size);
  }
  return best;
}
