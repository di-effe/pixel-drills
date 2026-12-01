import type { Rng } from '../core/rng';
import { PixelBuffer } from './buffer';
import { hexToRgb } from './colour';

/**
 * Cluster, noise and material drills for module M09. A patch is a grid of cells (digits): 0 base colour, 1 accent, 2 deep.
 * A cluster is a group of same-coloured pixels joined by their sides (4-connectivity). An orphan pixel is a pixel whose
 * colour differs from all of its 8 neighbours (the rule of `graders/analysis/clusters.ts`).
 */
export const CLUSTER_ART = 'cluster-art';
export interface ClusterParams { w: number; h: number; cells: string; colours: string[] }
export type Grid = number[][]; // [y][x]

export const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => new Array<number>(w).fill(0));
const NEIGHBOURS8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const;

/** Pixels whose value differs from every in-bounds 8-neighbour. */
export function findOrphans(g: Grid): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  g.forEach((row, y) => row.forEach((v, x) => {
    if (NEIGHBOURS8.every(([dx, dy]) => { const n = g[y + dy!]?.[x + dx!]; return n === undefined || n !== v; })) out.push({ x, y });
  }));
  return out;
}

/** Grow one compact blob of `size` pixels (value 1) that touches no other 1, not even diagonally. Returns false if it did not fit. */
function growCluster(g: Grid, rng: Rng, size: number): boolean {
  const h = g.length, w = g[0]!.length;
  for (let attempt = 0; attempt < 60; attempt++) {
    const cells: [number, number][] = [[rng.int(1, w - 2), rng.int(1, h - 2)]];
    const key = (x: number, y: number) => y * w + x;
    const mine = new Set<number>([key(cells[0]![0], cells[0]![1])]);
    const free = (x: number, y: number) => x >= 1 && y >= 1 && x < w - 1 && y < h - 1 && NEIGHBOURS8.every(([dx, dy]) => { const nx = x + dx!, ny = y + dy!; return g[ny]![nx] === 0 || mine.has(key(nx, ny)); }) && g[y]![x] === 0;
    if (!free(cells[0]![0], cells[0]![1])) continue;
    while (cells.length < size) {
      const opts: [number, number][] = [];
      for (const [cx, cy] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const x = cx + dx, y = cy + dy;
        if (!mine.has(key(x, y)) && free(x, y)) opts.push([x, y]);
      }
      if (!opts.length) break;
      const [x, y] = rng.pick(opts);
      cells.push([x, y]); mine.add(key(x, y));
    }
    if (cells.length < size) continue;
    for (const [x, y] of cells) g[y]![x] = 1;
    return true;
  }
  return false;
}

/** A patch of `count` separate clusters of 3..`maxSize` pixels. No orphans by construction. */
export function clusterPatch(rng: Rng, w: number, h: number, count: number, maxSize: number): Grid {
  const g = blank(w, h);
  let made = 0, tries = 0;
  while (made < count && tries++ < count * 6) if (growCluster(g, rng, rng.int(3, maxSize))) made++;
  return g;
}

export const countOf = (g: Grid, v = 1): number => g.flat().filter((c) => c === v).length;

/** The same number of accent pixels as `like`, scattered at random (clumps and gaps, many orphans). */
export function scatterPatch(rng: Rng, like: Grid): Grid {
  const h = like.length, w = like[0]!.length, want = countOf(like);
  for (let attempt = 0; attempt < 50; attempt++) {
    const g = blank(w, h);
    let n = 0;
    while (n < want) { const x = rng.int(0, w - 1), y = rng.int(0, h - 1); if (!g[y]![x]) { g[y]![x] = 1; n++; } }
    if (findOrphans(g).length >= Math.max(3, Math.floor(want / 3))) return g;
  }
  throw new Error('scatterPatch: could not make a noisy patch');
}

/** Clean clusters plus `orphans` stray pixels dropped on base cells whose whole neighbourhood is base. Returns the strays. */
export function speckle(rng: Rng, g: Grid, orphans: number): { x: number; y: number }[] {
  const h = g.length, w = g[0]!.length, planted: { x: number; y: number }[] = [];
  for (let attempt = 0; attempt < 400 && planted.length < orphans; attempt++) {
    const x = rng.int(1, w - 2), y = rng.int(1, h - 2);
    if (g[y]![x] === 0 && NEIGHBOURS8.every(([dx, dy]) => g[y + dy!]![x + dx!] === 0)) { g[y]![x] = 1; planted.push({ x, y }); }
  }
  return planted;
}

export type MaterialId = 'wood' | 'brick' | 'grass' | 'water';
/** 16x16 procedural material swatches in three colours (0 base, 1 light, 2 dark). */
export function materialPatch(rng: Rng, id: MaterialId, n = 16): Grid {
  const g = blank(n, n);
  const run = (y: number, x0: number, len: number, v: number) => { for (let x = x0; x < Math.min(n, x0 + len); x++) g[y]![x] = v; };
  if (id === 'wood') {
    // Long, nearly horizontal dark grain lines in rows spaced 2-3 apart, with a lighter line under some.
    for (let y = rng.int(0, 1); y < n; y += rng.int(2, 3)) {
      let x = rng.int(-4, 2);
      while (x < n) { const len = rng.int(5, 10); run(y, x, len, 2); if (y + 1 < n && rng.next() < 0.5) run(y + 1, x + 1, len - 2, 1); x += len + rng.int(1, 3); }
    }
  } else if (id === 'brick') {
    const bw = 8, bh = 4;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const band = Math.floor(y / bh), off = band % 2 ? bw / 2 : 0;
      if (y % bh === bh - 1 || (x + off) % bw === 0) g[y]![x] = 2; // mortar
    }
    for (let band = 0; band * bh < n; band++) for (let b = 0; b < 3; b++) if (rng.next() < 0.4) {
      const off = band % 2 ? bw / 2 : 0, x0 = b * bw - off + 1;
      for (let y = band * bh; y < band * bh + bh - 1; y++) for (let x = x0; x < x0 + bw - 1; x++) if (x >= 0 && x < n && g[y]![x] === 0) g[y]![x] = 1;
    }
  } else if (id === 'grass') {
    // Upright blades every 2-3 columns (never side by side): a light tip over a dark stem, standing on a dark ground line.
    for (let x = rng.int(0, 1); x < n; x += rng.int(2, 3)) {
      const len = rng.int(3, 5), top = rng.int(1, n - len - 1);
      for (let k = 0; k < len; k++) g[top + k]![x] = k === 0 ? 1 : 2;
    }
  } else {
    // Wavy light dashes on rows 3 apart, each shifted from the one above; a dark line below every dash.
    for (let y = 1, r = 0; y < n - 1; y += 3, r++) {
      let x = (r * 3 + rng.int(0, 2)) % 6 - 3;
      while (x < n) { const len = rng.int(3, 4); run(y, x, len, 1); run(y + 1, x + 1, len - 1, 2); x += len + rng.int(2, 3); }
    }
  }
  return g;
}

export const clusterCells = (g: Grid): string => g.map((r) => r.join('')).join('');
export const clusterRef = (g: Grid, colours: string[]) => ({ renderer: CLUSTER_ART, params: { w: g[0]!.length, h: g.length, cells: clusterCells(g), colours } satisfies ClusterParams });
export function renderClusters(p: ClusterParams): PixelBuffer {
  const buf = new PixelBuffer(p.w, p.h);
  const cols = p.colours.map(hexToRgb);
  for (let i = 0; i < p.cells.length; i++) buf.set(i % p.w, Math.floor(i / p.w), cols[Number(p.cells[i])]!);
  return buf;
}
