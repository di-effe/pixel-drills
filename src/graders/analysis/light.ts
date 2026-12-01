import type { PixelImage } from '../../core/registry';
import { valueAt } from './value';

export interface LightEstimate {
  /** Direction the light comes FROM, degrees clockwise from the top (0 = top, 90 = right). Undefined when the image is flat. */
  angle?: number;
  /** R² of the linear brightness fit (0 = no directional gradient, 1 = a perfect ramp). */
  directional: number;
  /** Correlation of brightness with closeness to the centroid (1 = centre lightest, edges darkest). */
  radial: number;
  /** 0..1, how pillow-like the shading is: radial pattern explains more than any light direction. */
  pillow: number;
}

/**
 * Light direction + pillow heuristic (CLAUDE.md §4.4) from the brightness of opaque pixels.
 * Fits value ≈ a + b·x + c·y; the light comes from where the fit is brightest.
 * Limitation: it judges the whole opaque area as one object. A cast shadow or a second object
 * pulls the fit, so exercises with several forms should pass a region per form.
 */
export function estimateLight(img: PixelImage, region?: { x0: number; y0: number; x1: number; y1: number }): LightEstimate {
  const x0 = region?.x0 ?? 0, y0 = region?.y0 ?? 0, x1 = region?.x1 ?? img.width - 1, y1 = region?.y1 ?? img.height - 1;
  const pts: { x: number; y: number; v: number }[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const v = valueAt(img, x, y);
    if (v !== undefined) pts.push({ x, y, v });
  }
  const n = pts.length;
  if (n < 3) return { directional: 0, radial: 0, pillow: 0 };
  const mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n, mv = pts.reduce((s, p) => s + p.v, 0) / n;
  let sxx = 0, syy = 0, sxy = 0, sxv = 0, syv = 0, svv = 0;
  for (const p of pts) {
    const dx = p.x - mx, dy = p.y - my, dv = p.v - mv;
    sxx += dx * dx; syy += dy * dy; sxy += dx * dy; sxv += dx * dv; syv += dy * dv; svv += dv * dv;
  }
  if (svv < 1e-9) return { directional: 0, radial: 0, pillow: 0 };
  const det = sxx * syy - sxy * sxy;
  const b = det > 1e-9 ? (sxv * syy - syv * sxy) / det : 0;
  const c = det > 1e-9 ? (syv * sxx - sxv * sxy) / det : 0;
  const directional = Math.min(1, (b * sxv + c * syv) / svv);
  // Radial: correlation of value with negative distance from the centroid.
  const dist = pts.map((p) => Math.hypot(p.x - mx, p.y - my));
  const md = dist.reduce((s, d) => s + d, 0) / n;
  let sdd = 0, sdv = 0;
  pts.forEach((p, i) => { const dd = dist[i]! - md; sdd += dd * dd; sdv += dd * (p.v - mv); });
  const radial = sdd > 1e-9 ? -sdv / Math.sqrt(sdd * svv) : 0;
  const rad2 = radial > 0 ? radial * radial : 0;
  const pillow = rad2 + directional > 1e-9 ? rad2 / (rad2 + directional) : 0;
  const angle = b === 0 && c === 0 ? undefined : ((Math.atan2(b, -c) * 180) / Math.PI + 360) % 360;
  return { angle, directional, radial, pillow };
}

/** Smallest difference between two compass angles, 0..180. */
export const angleDiff = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

const NAMED: Record<string, number> = {
  top: 0, 'top-right': 45, right: 90, 'bottom-right': 135, bottom: 180, 'bottom-left': 225, left: 270, 'top-left': 315,
};
/** `top-left`, `135` or 135 → degrees clockwise from the top. */
export function parseAngle(v: unknown): number {
  if (typeof v === 'number') return ((v % 360) + 360) % 360;
  const s = String(v);
  if (s in NAMED) return NAMED[s]!;
  const n = Number(s);
  if (Number.isFinite(n)) return ((n % 360) + 360) % 360;
  throw new Error(`unknown light direction "${s}"`);
}
