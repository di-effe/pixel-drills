import { PixelBuffer } from './buffer';
import { hexToRgb, hsvToRgb, oklabL, rgbToHex, type RGB } from './colour';

/**
 * Layered landscape scenes for module M12 (backgrounds, depth, parallax): a flat sky, hill layers from far to near,
 * and an optional small figure standing in front. Hills are columns of a sum of two sines, so every scene is
 * reproducible from its params.
 */
export const SCENE_LAYERS = 'scene-layers';
export interface HillLayer { hex: string; base: number; amp: number; freq: number; phase: number }
export interface SceneFigure { hex: string; x: number; y: number }
export interface SceneParams { w: number; h: number; sky: string; layers: HillLayer[]; figure?: SceneFigure }

/** Top row of the hill at column x. */
export function hillTop(l: HillLayer, x: number, w: number): number {
  const t = (2 * Math.PI * l.freq * x) / w + l.phase;
  return Math.round(l.base + (l.amp * (Math.sin(t) + 0.5 * Math.sin(2.3 * t + l.phase * 1.7))) / 1.5);
}

/** A figure is a 4x4 head over a 6x8 body (10 rows); (x, y) is its top-left corner. */
export const FIGURE_W = 6;
export const FIGURE_H = 12;

export function renderScene(p: SceneParams): PixelBuffer {
  const buf = new PixelBuffer(p.w, p.h);
  buf.fill(hexToRgb(p.sky));
  for (const l of p.layers) {
    const c = hexToRgb(l.hex);
    for (let x = 0; x < p.w; x++) for (let y = Math.max(0, hillTop(l, x, p.w)); y < p.h; y++) buf.set(x, y, c);
  }
  if (p.figure) {
    const c = hexToRgb(p.figure.hex), { x, y } = p.figure;
    for (let dy = 0; dy < 4; dy++) for (let dx = 1; dx < 5; dx++) buf.set(x + dx, y + dy, c);
    for (let dy = 4; dy < FIGURE_H; dy++) for (let dx = 0; dx < FIGURE_W; dx++) buf.set(x + dx, y + dy, c);
  }
  return buf;
}

/** Mix two colours in RGB: t = 0 gives `a`, t = 1 gives `b`. */
export function mixHex(a: string, b: string, t: number): string {
  const x = hexToRgb(a), y = hexToRgb(b);
  return rgbToHex(x.map((v, i) => Math.round(v + (y[i]! - v) * t)) as unknown as RGB);
}

/** A saturated-ish colour with the given OKLab lightness (found by scanning V), or undefined if out of reach. */
export function colourWithL(hue: number, sat: number, target: number): string | undefined {
  let best: string | undefined, bestErr = 0.01;
  for (let v = 0.02; v <= 1; v += 0.005) {
    const rgb = hsvToRgb([hue, sat, v]);
    const err = Math.abs(oklabL(rgb) - target);
    if (err < bestErr) { bestErr = err; best = rgbToHex(rgb); }
  }
  return best;
}
