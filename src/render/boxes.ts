import { blank, type Grid } from './clusters';

/**
 * A crate (a plain box) drawn in the four views of module M15, as Grids for the `cluster-art` renderer.
 * Values: 0 stage, 1 top face (lightest), 2 front or left face, 3 right face (darkest), 4 ground line.
 *  - side: the front face only, standing on a ground line (without it a side view and a top-down view are both a plain square).        - top-down: the top face only.
 *  - three-quarter: top face above the front face (both rectangles).
 *  - isometric 2:1: rhombus top, left and right faces; every edge runs 2 px across for 1 px down.
 */
export type View = 'side' | 'top-down' | 'three-quarter' | 'isometric';
export const VIEWS: View[] = ['side', 'top-down', 'three-quarter', 'isometric'];
export const VIEW_LABEL: Record<View, string> = { 'side': 'Side view', 'top-down': 'Top-down', 'three-quarter': 'Three-quarter', 'isometric': 'Isometric 2:1' };

type Pt = [number, number];
/** Fill a polygon on the pixel grid: a pixel is inside when its centre is. Even-odd rule. */
function fillPoly(g: Grid, poly: Pt[], v: number): void {
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0]!.length; x++) {
    const px = x + 0.5, py = y + 0.5;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
    if (inside && g[y]![x] === 0) g[y]![x] = v;
  }
}
const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

/** The crate centred on a `size` x `size` cell. `s` is the edge length in pixels (even). */
export function crate(view: View, size: number, s: number): Grid {
  const g = blank(size, size), cx = size / 2;
  if (view === 'side') {
    fillPoly(g, rect(cx - s / 2, (size - s) / 2, s, s), 2);
    fillPoly(g, rect(0, (size - s) / 2 + s, size, 2), 4);
  }
  else if (view === 'top-down') fillPoly(g, rect(cx - s / 2, (size - s) / 2, s, s), 1);
  else if (view === 'three-quarter') {
    const t = Math.round(s / 2), y0 = Math.round((size - s - t) / 2);
    fillPoly(g, rect(cx - s / 2, y0, s, t), 1);
    fillPoly(g, rect(cx - s / 2, y0 + t, s, s), 2);
  } else {
    const a = 2 * Math.round(s * 0.4), h = Math.round(s * 0.8), y0 = Math.round((size - a - h) / 2);
    fillPoly(g, [[cx - a, y0 + a / 2], [cx, y0], [cx + a, y0 + a / 2], [cx, y0 + a]], 1);
    fillPoly(g, [[cx - a, y0 + a / 2], [cx, y0 + a], [cx, y0 + a + h], [cx - a, y0 + a / 2 + h]], 2);
    fillPoly(g, [[cx + a, y0 + a / 2], [cx, y0 + a], [cx, y0 + a + h], [cx + a, y0 + a / 2 + h]], 3);
  }
  return g;
}

/** A line made of rows of the given run lengths, each row starting where the last one ended (the pixel-perfect staircase). */
export function runLine(w: number, h: number, runs: number[], x0 = 1, y0 = 1): Grid {
  const g = blank(w, h);
  let x = x0;
  runs.forEach((r, i) => { for (let k = 0; k < r; k++) if (g[y0 + i] && x + k < w) g[y0 + i]![x + k] = 1; x += r; });
  return g;
}
